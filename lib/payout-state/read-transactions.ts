import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { PayoutStateError } from "./errors";
import { parseCents } from "./money";
import {
  BALANCE_STATUSES,
  PAYOUT_STATUSES,
  TRANSACTION_TYPES,
  type Transaction,
} from "./types";

/** The only columns the service reads (see plan.md). */
export const REQUIRED_COLUMNS = [
  "balance_transaction_id",
  "account_id",
  "created_at",
  "available_on",
  "type",
  "amount",
  "currency",
  "balance_status",
  "payout_id",
  "payout_status",
  "payout_arrival_date",
  "running_available_balance",
  "running_pending_balance",
] as const;

type Column = (typeof REQUIRED_COLUMNS)[number];

const invalid = (detail: string) => new PayoutStateError("invalid_data", detail);

function isCalendarDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function toTransaction(row: Record<Column, string>, line: number): Transaction {
  const fail = (column: Column) =>
    invalid(`line ${line}: unexpected ${column}: ${JSON.stringify(row[column])}`);

  const date = (column: Column) => {
    if (!isCalendarDate(row[column])) throw fail(column);
    return row[column];
  };
  const money = (column: Column) => {
    const cents = parseCents(row[column]);
    if (cents === null) throw fail(column);
    return cents;
  };
  const oneOf = <T extends string>(column: Column, allowed: readonly T[]): T => {
    const value = row[column] as T;
    if (!allowed.includes(value)) throw fail(column);
    return value;
  };

  const idMatch = /^txn_(\d+)$/.exec(row.balance_transaction_id);
  if (!idMatch) throw fail("balance_transaction_id");
  if (!row.account_id) throw fail("account_id");
  if (row.currency !== "usd") throw fail("currency");

  const payoutStatus = oneOf("payout_status", PAYOUT_STATUSES);
  if (payoutStatus && !row.payout_id) throw fail("payout_id");

  const needsArrival = ["pending", "in_transit", "canceled"].includes(payoutStatus);
  const payoutArrivalDate =
    row.payout_arrival_date || needsArrival ? date("payout_arrival_date") : "";

  return {
    id: row.balance_transaction_id,
    number: Number(idMatch[1]),
    accountId: row.account_id,
    createdAt: date("created_at"),
    availableOn: date("available_on"),
    type: oneOf("type", TRANSACTION_TYPES),
    amount: money("amount"),
    balanceStatus: oneOf("balance_status", BALANCE_STATUSES),
    payoutId: row.payout_id,
    payoutStatus,
    payoutArrivalDate,
    runningAvailable: money("running_available_balance"),
    runningPending: money("running_pending_balance"),
  };
}

/** Parses the CSV text and checks every row (data checks V1 and V3). */
export function parseTransactions(text: string): Transaction[] {
  let records: string[][];
  try {
    records = parse(text, { bom: true, skip_empty_lines: true });
  } catch (error) {
    throw invalid(`not a readable CSV: ${(error as Error).message}`);
  }

  const [header, ...body] = records;
  if (!header || body.length === 0) throw invalid("the file has no transactions");
  const missing = REQUIRED_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length > 0) throw invalid(`missing columns: ${missing.join(", ")}`);

  const transactions = body.map((fields, index) => {
    const row = Object.fromEntries(
      REQUIRED_COLUMNS.map((column) => [column, fields[header.indexOf(column)]]),
    ) as Record<Column, string>;
    return toTransaction(row, index + 2);
  });

  if (new Set(transactions.map((t) => t.number)).size !== transactions.length) {
    throw invalid("transaction ids are not unique");
  }
  return transactions;
}

export async function readTransactions(path: string): Promise<Transaction[]> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    throw new PayoutStateError("data_unavailable", `cannot read ${path}: ${(error as Error).message}`);
  }
  return parseTransactions(text);
}
