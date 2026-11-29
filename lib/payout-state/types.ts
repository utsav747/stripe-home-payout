export const TRANSACTION_TYPES = ["charge", "fee", "refund", "payout", "payout_cancel"] as const;
export const BALANCE_STATUSES = ["available", "pending"] as const;
export const PAYOUT_STATUSES = ["", "pending", "in_transit", "paid", "canceled", "failed"] as const;

/** One checked row of the balance transaction file. Amounts are integer cents. */
export interface Transaction {
  id: string;
  /** The number in the id, used to order rows that share a date. */
  number: number;
  accountId: string;
  createdAt: string;
  availableOn: string;
  type: (typeof TRANSACTION_TYPES)[number];
  amount: number;
  balanceStatus: (typeof BALANCE_STATUSES)[number];
  payoutId: string;
  payoutStatus: (typeof PAYOUT_STATUSES)[number];
  payoutArrivalDate: string;
  runningAvailable: number;
  runningPending: number;
}

export type PayoutState =
  | "negative_after_refund"
  | "payout_scheduled"
  | "pending_only"
  | "no_payout";

/** The nine fields of payout_state_response.schema.json. */
export interface PayoutStateResponse {
  account_id: string;
  state: PayoutState;
  available_balance: number;
  pending_balance: number;
  next_payout_id: string | null;
  next_payout_amount: number | null;
  next_payout_arrival_date: string | null;
  pending_available_on: string | null;
  message: string;
}
