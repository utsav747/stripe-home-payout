import { describe, expect, it } from "vitest";
import { formatUsd, parseCents } from "../../lib/payout-state/money";
import {
  parseTransactions,
  readTransactions,
  REQUIRED_COLUMNS,
} from "../../lib/payout-state/read-transactions";

const good: Record<string, string> = {
  balance_transaction_id: "txn_0001",
  account_id: "acct_a",
  created_at: "2026-09-01",
  available_on: "2026-09-03",
  type: "charge",
  amount: "10.5",
  currency: "usd",
  balance_status: "available",
  payout_id: "",
  payout_status: "",
  payout_arrival_date: "",
  running_available_balance: "-0.05",
  running_pending_balance: "0.0",
};

const csv = (...rows: Record<string, string>[]) =>
  [REQUIRED_COLUMNS.join(","), ...rows.map((r) => REQUIRED_COLUMNS.map((c) => r[c]).join(","))].join("\n");

describe("money", () => {
  it.each([
    ["1874.55", 187455],
    ["-1874.55", -187455],
    ["0.29", 29],
    ["9.9", 990],
    ["12", 1200],
    ["-0.0", 0],
  ])("reads %s exactly", (text, cents) => {
    expect(parseCents(text)).toBe(cents);
  });

  it.each(["", "1.005", "1,000.00", "1e3", "$5", " 5", "99999999999999999"])("rejects %j", (text) => {
    expect(parseCents(text)).toBeNull();
  });

  it.each([
    [125000, "$1,250.00"],
    [-187455, "-$1,874.55"],
    [0, "$0.00"],
    [5, "$0.05"],
    [-5, "-$0.05"],
    [123456789, "$1,234,567.89"],
  ])("formats %i as %s", (cents, text) => {
    expect(formatUsd(cents)).toBe(text);
  });
});

describe("reading transactions", () => {
  it("converts a row to cents", () => {
    expect(parseTransactions(csv(good))[0]).toMatchObject({ amount: 1050, runningAvailable: -5 });
  });

  it.each([
    ["balance_transaction_id", "abc"],
    ["account_id", ""],
    ["created_at", "2026-02-30"],
    ["available_on", ""],
    ["type", "transfer"],
    ["amount", "ten"],
    ["currency", "eur"],
    ["balance_status", "held"],
    ["payout_status", "sent"],
    ["payout_arrival_date", "soon"],
    ["running_available_balance", ""],
    ["running_pending_balance", "1.234"],
  ])("rejects a bad %s", (column, value) => {
    expect(() => parseTransactions(csv({ ...good, [column]: value }))).toThrowError(
      expect.objectContaining({ code: "invalid_data" }),
    );
  });

  it.each([
    ["an empty file", ""],
    ["a header only", csv()],
    ["a missing column", "account_id\nacct_a"],
    ["a repeated id", csv(good, good)],
    ["a short row", `${csv(good)}\ntxn_0002,acct_a`],
  ])("rejects %s", (_label, text) => {
    expect(() => parseTransactions(text)).toThrowError(
      expect.objectContaining({ code: "invalid_data" }),
    );
  });

  it("rejects an open payout with no id or arrival date", () => {
    const incomplete: Record<string, string>[] = [
      { payout_status: "pending", payout_arrival_date: "2026-09-05" },
      { payout_status: "pending", payout_id: "po_1" },
    ];
    for (const changes of incomplete) {
      expect(() => parseTransactions(csv({ ...good, ...changes }))).toThrowError(
        expect.objectContaining({ code: "invalid_data" }),
      );
    }
  });

  it("reports a missing file as unavailable", async () => {
    await expect(readTransactions("no-such-file.csv")).rejects.toMatchObject({
      code: "data_unavailable",
    });
  });
});
