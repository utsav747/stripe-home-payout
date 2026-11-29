import { describe, expect, it } from "vitest";
import { derivePayoutState } from "../../lib/payout-state/derive";
import type { Transaction } from "../../lib/payout-state/types";
import { validateResponse } from "../cases";

const ACCOUNT = "acct_a";
let counter = 0;

function row(changes: Partial<Transaction> = {}): Transaction {
  counter += 1;
  return {
    id: `txn_${counter}`,
    number: counter,
    accountId: ACCOUNT,
    createdAt: "2026-11-10",
    availableOn: "2026-11-12",
    type: "charge",
    amount: 1000,
    balanceStatus: "available",
    payoutId: "",
    payoutStatus: "",
    payoutArrivalDate: "",
    runningAvailable: 0,
    runningPending: 0,
    ...changes,
  };
}

function payout(changes: Partial<Transaction> = {}): Transaction {
  return row({
    type: "payout",
    amount: -5000,
    payoutId: "po_1",
    payoutStatus: "pending",
    payoutArrivalDate: "2026-11-18",
    ...changes,
  });
}

/** A refund takes the balance below zero while a payout is scheduled and then canceled. */
function negativeLedger(payoutChanges: Partial<Transaction> = {}): Transaction[] {
  const canceled = { payoutStatus: "canceled", payoutArrivalDate: "2026-11-17" } as const;
  return [
    row({ createdAt: "2026-11-10", runningAvailable: 5000 }),
    payout({ ...canceled, createdAt: "2026-11-13", runningAvailable: 0, ...payoutChanges }),
    row({ type: "refund", amount: -9000, createdAt: "2026-11-13", runningAvailable: -9000 }),
    payout({
      ...canceled,
      type: "payout_cancel",
      amount: 5000,
      createdAt: "2026-11-16",
      runningAvailable: -4000,
    }),
  ];
}

function derive(rows: Transaction[]) {
  const response = derivePayoutState(rows, ACCOUNT);
  validateResponse(response);
  expect(validateResponse.errors).toBeNull();
  return response;
}

function expectError(rows: Transaction[], code: string, account = ACCOUNT) {
  expect(() => derivePayoutState(rows, account)).toThrowError(expect.objectContaining({ code }));
}

describe("latest transaction", () => {
  it("takes the latest date, then the highest transaction number", () => {
    const rows = [
      row({ number: 9, createdAt: "2026-11-16", runningAvailable: 900 }),
      row({ number: 10, createdAt: "2026-11-16", runningAvailable: 1000 }),
      row({ number: 99, createdAt: "2026-11-15", runningAvailable: 9900 }),
    ];
    expect(derive(rows).available_balance).toBe(1000);
  });

  it("changes the answer when the data changes", () => {
    expect(derive([row({ runningAvailable: 8500 })]).message).toContain("$85.00");
    expect(derive([row({ runningAvailable: 8600 })]).message).toContain("$86.00");
    expect(derive([row({ runningPending: 7, balanceStatus: "pending" })]).state).toBe("pending_only");
  });
});

describe("payout_scheduled", () => {
  it("reports the payout as a positive amount", () => {
    expect(derive([payout({ runningAvailable: 100 })])).toMatchObject({
      state: "payout_scheduled",
      next_payout_id: "po_1",
      next_payout_amount: 5000,
    });
  });

  it("accepts in_transit and a $0 balance", () => {
    expect(derive([payout({ payoutStatus: "in_transit" })]).state).toBe("payout_scheduled");
  });

  it("picks the earliest arrival date", () => {
    const rows = [
      payout({ payoutId: "po_1", payoutArrivalDate: "2026-11-20" }),
      payout({ payoutId: "po_2", payoutArrivalDate: "2026-11-19" }),
    ];
    expect(derive(rows).next_payout_id).toBe("po_2");
  });

  it("breaks an arrival tie with the lower id", () => {
    const rows = [payout({ payoutId: "po_b" }), payout({ payoutId: "po_a" })];
    expect(derive(rows).next_payout_id).toBe("po_a");
  });

  it("keeps an open payout whose arrival date has passed", () => {
    const rows = [payout({ payoutArrivalDate: "2026-01-01" }), row({ createdAt: "2026-11-16" })];
    expect(derive(rows).next_payout_arrival_date).toBe("2026-01-01");
  });

  it.each(["paid", "canceled", "failed"] as const)("ignores a %s payout", (payoutStatus) => {
    expect(derive([payout({ payoutStatus })]).state).toBe("no_payout");
  });
});

describe("pending money", () => {
  it("reports the earliest pending date", () => {
    const rows = [
      row({ balanceStatus: "pending", availableOn: "2026-11-20" }),
      row({ balanceStatus: "pending", availableOn: "2026-11-18", runningPending: 125000 }),
    ];
    expect(derive(rows)).toMatchObject({ state: "pending_only", pending_available_on: "2026-11-18" });
  });

  it("matches no state with money both available and pending", () => {
    expectError(
      [row({ balanceStatus: "pending", runningAvailable: 1, runningPending: 100 })],
      "no_matching_state",
    );
  });

  it("leaves the date empty when the pending balance is 0", () => {
    expect(derive([row({ balanceStatus: "pending" })]).pending_available_on).toBeNull();
  });
});

describe("no_payout", () => {
  it("accepts a $0 balance with nothing pending", () => {
    expect(derive([row()]).state).toBe("no_payout");
  });
});

describe("negative_after_refund", () => {
  it("matches a refund that canceled a scheduled payout", () => {
    expect(derive(negativeLedger())).toMatchObject({
      state: "negative_after_refund",
      available_balance: -4000,
      next_payout_id: null,
    });
  });

  it("needs a canceled payout", () => {
    expectError(negativeLedger({ payoutStatus: "paid" }).slice(0, 3), "no_matching_state");
  });

  it("needs the payout to have been scheduled on the refund date", () => {
    const rows = negativeLedger({ createdAt: "2026-11-01", payoutArrivalDate: "2026-11-03" });
    expectError(rows.slice(0, 3), "no_matching_state");
  });

  it("needs the refund to be what took the balance below zero", () => {
    const rows = negativeLedger();
    rows[1] = { ...rows[1], runningAvailable: -1 };
    expectError(rows, "no_matching_state");
  });

  it("ignores an earlier crossing once the balance has recovered", () => {
    const later = row({ type: "fee", createdAt: "2026-11-16", number: 10_000, runningAvailable: -5 });
    const recovered = row({ createdAt: "2026-11-16", number: 9_999, runningAvailable: 50 });
    expectError([...negativeLedger(), recovered, later], "no_matching_state");
  });

  it("matches no state while another payout is open", () => {
    const open = payout({ payoutId: "po_2", createdAt: "2026-11-12", runningAvailable: 5000 });
    expectError([...negativeLedger(), open], "no_matching_state");
  });
});

describe("data checks", () => {
  it("rejects an unknown account", () => {
    expectError([row()], "account_not_found", "acct_other");
  });

  it("rejects two accounts", () => {
    expectError([row(), row({ accountId: "acct_b" })], "invalid_data");
  });

  it("rejects no transactions", () => {
    expectError([], "invalid_data");
  });

  it("rejects a negative pending balance", () => {
    expectError([row({ runningPending: -1 })], "invalid_data");
  });

  it("rejects pending money with no pending transaction", () => {
    expectError([row({ runningPending: 1 })], "invalid_data");
  });

  it("rejects a payout that is both open and closed", () => {
    expectError([payout(), payout({ payoutStatus: "canceled" })], "invalid_data");
  });

  it.each([
    ["a bad id", { payoutId: "po_00txn_73" }],
    ["a positive amount", { amount: 5000 }],
    ["no payout row", { type: "payout_cancel" as const }],
  ])("rejects a next payout with %s", (_label, changes) => {
    expectError([payout(changes)], "invalid_data");
  });

  it("rejects a next payout with two payout rows", () => {
    expectError([payout(), payout()], "invalid_data");
  });
});
