import { PayoutStateError } from "./errors";
import { buildMessage } from "./messages";
import type { PayoutState, PayoutStateResponse, Transaction } from "./types";

const OPEN_STATUSES = new Set(["pending", "in_transit"]);
const CLOSED_STATUSES = new Set(["paid", "canceled", "failed"]);

const invalid = (detail: string) => new PayoutStateError("invalid_data", detail);
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

interface Payout {
  id: string;
  amount: number;
  arrivalDate: string;
}

/** The open payout with the earliest arrival date, then the lowest id. */
function findNextPayout(rows: Transaction[]): Payout | null {
  const openRows = rows.filter((row) => OPEN_STATUSES.has(row.payoutStatus));
  const openIds = new Set(openRows.map((row) => row.payoutId));

  const conflicting = rows.find(
    (row) => openIds.has(row.payoutId) && CLOSED_STATUSES.has(row.payoutStatus),
  );
  if (conflicting) throw invalid(`payout ${conflicting.payoutId} is both open and closed`);

  const candidates = [...openIds].map((id) => {
    const own = openRows.filter((row) => row.payoutId === id);
    const payoutRows = own.filter((row) => row.type === "payout");
    const dates = (payoutRows.length > 0 ? payoutRows : own).map((row) => row.payoutArrivalDate);
    return { id, payoutRows, arrivalDate: dates.sort(compareText)[0] };
  });
  candidates.sort((a, b) => compareText(a.arrivalDate, b.arrivalDate) || compareText(a.id, b.id));

  const next = candidates[0];
  if (!next) return null;
  if (!/^po_[A-Za-z0-9]+$/.test(next.id)) throw invalid(`unexpected payout id: ${next.id}`);
  if (next.payoutRows.length !== 1) {
    throw invalid(`payout ${next.id} needs exactly one payout row, found ${next.payoutRows.length}`);
  }
  const [row] = next.payoutRows;
  if (row.amount >= 0) throw invalid(`payout ${next.id} does not have a negative amount`);
  return { id: next.id, amount: -row.amount, arrivalDate: row.payoutArrivalDate };
}

/**
 * True when a refund took the available balance below $0, it has stayed there,
 * and a payout that was scheduled on the refund date was canceled.
 */
function refundCanceledPayout(ordered: Transaction[]): boolean {
  let crossing: Transaction | null = null;
  let wasNegative = false;
  for (const row of ordered) {
    const isNegative = row.runningAvailable < 0;
    if (!isNegative) crossing = null;
    else if (!wasNegative) crossing = row;
    wasNegative = isNegative;
  }
  if (crossing?.type !== "refund") return false;

  const refundDate = crossing.createdAt;
  return ordered.some(
    (row) =>
      row.type === "payout" &&
      row.payoutStatus === "canceled" &&
      row.createdAt <= refundDate &&
      refundDate <= row.payoutArrivalDate,
  );
}

/** Works out the response for one account from its balance transactions. */
export function derivePayoutState(
  transactions: Transaction[],
  accountId: string,
): PayoutStateResponse {
  const accounts = new Set(transactions.map((row) => row.accountId));
  if (accounts.size !== 1) throw invalid(`expected one account, found ${accounts.size}`);
  if (!accounts.has(accountId)) {
    throw new PayoutStateError("account_not_found", `no transactions for ${accountId}`);
  }

  const ordered = [...transactions].sort(
    (a, b) => compareText(a.createdAt, b.createdAt) || a.number - b.number,
  );
  const latest = ordered[ordered.length - 1];
  const available = latest.runningAvailable;
  const pending = latest.runningPending;
  if (pending < 0) throw invalid(`latest pending balance is negative (${latest.id})`);

  let pendingAvailableOn: string | null = null;
  if (pending > 0) {
    const dates = ordered
      .filter((row) => row.balanceStatus === "pending")
      .map((row) => row.availableOn)
      .sort(compareText);
    if (dates.length === 0) throw invalid("pending balance above 0 with no pending transaction");
    pendingAvailableOn = dates[0];
  }

  const next = findNextPayout(ordered);

  let state: PayoutState;
  if (available < 0 && !next && refundCanceledPayout(ordered)) state = "negative_after_refund";
  else if (available >= 0 && next) state = "payout_scheduled";
  else if (available === 0 && pending > 0 && !next) state = "pending_only";
  else if (available >= 0 && pending === 0 && !next) state = "no_payout";
  else {
    throw new PayoutStateError(
      "no_matching_state",
      `available ${available}, pending ${pending}, open payout ${next?.id ?? "none"}`,
    );
  }

  const values = {
    account_id: latest.accountId,
    state,
    available_balance: available,
    pending_balance: pending,
    next_payout_id: next?.id ?? null,
    next_payout_amount: next?.amount ?? null,
    next_payout_arrival_date: next?.arrivalDate ?? null,
    pending_available_on: pendingAvailableOn,
  };
  return { ...values, message: buildMessage(values) };
}
