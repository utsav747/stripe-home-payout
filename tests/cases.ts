import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import type { PayoutStateResponse } from "../lib/payout-state/types";

/**
 * Test setup only. Each case is a data file and the answer expected from it; the
 * service never sees a case name. The data is SIMULATED, not Maria's records.
 */
const common = {
  account_id: "acct_test_maria_bakery",
  next_payout_id: null,
  next_payout_amount: null,
  next_payout_arrival_date: null,
  pending_available_on: null,
};

export const CASES: { name: string; port: number; file: string; expected: PayoutStateResponse }[] = [
  {
    name: "case_negative_after_refund",
    port: 4101,
    file: "fixtures/simulated/simulated_negative_after_refund.csv",
    expected: {
      ...common,
      state: "negative_after_refund",
      available_balance: -187455,
      pending_balance: 0,
      message:
        "The catering refund left your balance at -$1,874.55, so your payout was canceled. Payouts will resume once your balance is above $0.00.",
    },
  },
  {
    name: "case_payout_scheduled",
    port: 4102,
    file: "fixtures/simulated/simulated_payout_scheduled.csv",
    expected: {
      ...common,
      state: "payout_scheduled",
      available_balance: 31240,
      pending_balance: 0,
      next_payout_id: "po_0069",
      next_payout_amount: 420000,
      next_payout_arrival_date: "2026-11-18",
      message: "$4,200.00 is on its way to your bank and should arrive on Nov 18. No action needed.",
    },
  },
  {
    name: "case_pending_only",
    port: 4103,
    file: "fixtures/simulated/simulated_pending_only.csv",
    expected: {
      ...common,
      state: "pending_only",
      available_balance: 0,
      pending_balance: 125000,
      pending_available_on: "2026-11-18",
      message:
        "$1,250.00 is in your balance but still pending. It becomes available on Nov 18. No action needed.",
    },
  },
  {
    name: "case_no_payout",
    port: 4104,
    file: "fixtures/simulated/simulated_no_payout.csv",
    expected: {
      ...common,
      state: "no_payout",
      available_balance: 8500,
      pending_balance: 0,
      message: "No payout is scheduled right now. Your available balance is $85.00.",
    },
  },
];

const schema = JSON.parse(readFileSync("payout_state_response.schema.json", "utf8"));
export const validateResponse = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
