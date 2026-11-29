import { resolve } from "node:path";
import { derivePayoutState } from "./derive";
import { readTransactions } from "./read-transactions";
import type { PayoutStateResponse } from "./types";

export const DEFAULT_TRANSACTIONS_FILE = "maria_bakery_balance_transactions_sep_nov_2026.csv";

/**
 * Reads the configured file on every call. There is deliberately no fallback to
 * another file and no way for a caller to choose one.
 */
export async function getPayoutState(accountId: string): Promise<PayoutStateResponse> {
  const file = process.env.PAYOUT_TRANSACTIONS_FILE || DEFAULT_TRANSACTIONS_FILE;
  const path = resolve(/* turbopackIgnore: true */ process.cwd(), file);
  return derivePayoutState(await readTransactions(path), accountId);
}
