import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { derivePayoutState } from "../../lib/payout-state/derive";
import { MESSAGE_TEMPLATES } from "../../lib/payout-state/messages";
import { readTransactions } from "../../lib/payout-state/read-transactions";
import { CASES, validateResponse } from "../cases";

const ACCOUNT = "acct_test_maria_bakery";

describe.each(CASES)("$name (simulated data)", ({ file, expected }) => {
  it("reads all 420 rows", async () => {
    expect(await readTransactions(file)).toHaveLength(420);
  });

  it("returns the expected response, which satisfies the schema", async () => {
    const response = derivePayoutState(await readTransactions(file), ACCOUNT);
    expect(response).toEqual(expected);
    validateResponse(response);
    expect(validateResponse.errors).toBeNull();
  });

  it("does not depend on row order", async () => {
    const rows = await readTransactions(file);
    expect(derivePayoutState(rows.reverse(), ACCOUNT)).toEqual(expected);
  });
});

describe("the schema check", () => {
  const good = CASES[1].expected;

  it.each([
    ["an extra field", { ...good, extra: 1 }],
    ["a missing field", { ...good, message: undefined }],
    ["a fractional amount", { ...good, available_balance: 312.4 }],
    ["a negative pending balance", { ...good, pending_balance: -1 }],
    ["a payout id without an amount", { ...good, next_payout_amount: null }],
    ["an unfilled placeholder", { ...good, message: "{payout_amount}" }],
  ])("rejects %s", (_label, response) => {
    expect(validateResponse(JSON.parse(JSON.stringify(response)))).toBe(false);
  });
});

describe("message wording", () => {
  it("matches docs/payout-states.md word for word", () => {
    const doc = readFileSync("docs/payout-states.md", "utf8");
    const section = doc.split("## Messages")[1].split("## Triggers")[0];
    const rows = [...section.matchAll(/^\| ([a-z_]+_[a-z_]+) \| (.+) \|$/gm)];
    expect(Object.fromEntries(rows.map((row) => [row[1], row[2]]))).toEqual(MESSAGE_TEMPLATES);
  });
});

describe("the other CSV in the repo", () => {
  const file = "Maria's Bakery Balance Transactions, Sep-Nov 2026 (Stripe test mode).csv";

  it("is read in full and matches no state", async () => {
    const rows = await readTransactions(file);
    expect(rows).toHaveLength(420);
    expect(() => derivePayoutState(rows, ACCOUNT)).toThrowError(
      expect.objectContaining({ code: "no_matching_state" }),
    );
  });
});
