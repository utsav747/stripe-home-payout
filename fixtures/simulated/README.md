# Simulated payout state fixtures

**These are made-up test data, not Maria's records.** Do not use them to report her real balances or payouts.

Each file has 420 rows dated 1 September to 16 November 2026, with the same columns as the source CSV. A file has one latest row, so each file shows one state.

| File | Available | Pending | Next payout | Pending available on |
|---|---|---|---|---|
| `simulated_payout_scheduled.csv` | $312.40 | $0.00 | `po_0069`, $4,200.00, arrives 2026-11-18 | none |
| `simulated_pending_only.csv` | $0.00 | $1,250.00 | none | 2026-11-18 |
| `simulated_no_payout.csv` | $85.00 | $0.00 | none | none |
| `simulated_negative_after_refund.csv` | -$1,874.55 | $0.00 | none (`po_0069` canceled) | none |

## Where the target amounts come from

- $312.40, $4,200.00 and -$1,874.55: the current Home dashboard notes.
- $2,310.00 refund and $435.45 canceled payout: `test_cases.json`.
- $1,250.00 and $85.00: placeholders in `fixtures/home-payout-states.json`.
- Dates: chosen for the simulation.

## What was changed from `maria_bakery_corrected.csv`

- The earliest rows are kept as history, with dates moved into 1 September to 2 November. The latest source rows are replaced by a scripted ending for each state.
- The opening available balance is $2,000.00. It is not a column in the files.
- History payouts are 25% of the available balance at the time. A final payout on 9 November empties it.
- Charges become available 2 business days after creation (weekends and 7 September, 12 October and 11 November skipped). Other transactions affect the available balance at once.
- Two charges whose fee exceeded the amount get a fee of 2.9% + $0.30.
- Each canceled payout is paired with an earlier payout row.
- Transaction, source and payout ids are renumbered. Every description ends in "(simulated)".

History refunds and fees are not linked to real charges. Only the catering refund in `negative_after_refund` points to a charge in its file.

## Source

These files were generated from a local, uncommitted copy of the source data with recalculated balances. The generator is not part of this repository.
