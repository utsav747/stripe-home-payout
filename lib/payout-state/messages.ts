import { formatUsd } from "./money";
import type { PayoutState, PayoutStateResponse } from "./types";

/**
 * Copied word for word from docs/payout-states.md. A contract test fails if the
 * two differ.
 */
export const MESSAGE_TEMPLATES: Record<PayoutState, string> = {
  negative_after_refund:
    "The catering refund left your balance at {balance}, so your payout was canceled. Payouts will resume once your balance is above {zero_amount}.",
  payout_scheduled:
    "{payout_amount} is on its way to your bank and should arrive on {arrival_date}. No action needed.",
  pending_only:
    "{pending_amount} is in your balance but still pending. It becomes available on {available_date}. No action needed.",
  no_payout: "No payout is scheduled right now. Your available balance is {available_amount}.",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-18" -> "Nov 18" */
export function formatShortDate(isoDate: string): string {
  const [, month, day] = isoDate.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

export function buildMessage(values: Omit<PayoutStateResponse, "message">): string {
  const money = (cents: number | null) => (cents === null ? undefined : formatUsd(cents));
  const date = (iso: string | null) => (iso === null ? undefined : formatShortDate(iso));

  const placeholders: Record<string, string | undefined> = {
    balance: money(values.available_balance),
    zero_amount: formatUsd(0),
    payout_amount: money(values.next_payout_amount),
    arrival_date: date(values.next_payout_arrival_date),
    pending_amount: money(values.pending_balance),
    available_date: date(values.pending_available_on),
    available_amount: money(values.available_balance),
  };

  return MESSAGE_TEMPLATES[values.state].replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = placeholders[name];
    if (value === undefined) throw new Error(`no value for {${name}} in ${values.state}`);
    return value;
  });
}
