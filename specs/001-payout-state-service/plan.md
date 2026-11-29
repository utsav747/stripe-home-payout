# Implementation Plan: Payout State Service

**Branch**: none (work is on `main`) | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-payout-state-service/spec.md`

**Status**: **Approved and built on 2026-11-29.** The build request added the Home balance panel to the approved scope.

## Summary

A read-only Next.js service reads one balance transaction file and returns the nine-field payout state for one account. It checks `negative_after_refund`, `payout_scheduled`, `pending_only` and `no_payout` in that order. If none matches, or the data fails a check, it returns an error.

## Technical Context

**Language/Version**: TypeScript 5.9.3 on Node.js 22.12 or newer (built and tested on 26.7.0).

**Primary Dependencies**: Next.js 16.4.6 (App Router), React 19.3.1, `csv-parse` 7.0.3; for tests `ajv` 8.20.0 (JSON Schema 2020-12), Vitest 5.1.2 and Playwright 1.65.1.

**Storage**: One CSV file, read only. No database.

**Testing**: Vitest for the rules, Playwright for the endpoint, schema validation on every response.

**Target Platform**: Node.js server (not the Edge runtime, because the service reads a file).

**Project Type**: Web service.

**Performance Goals**: Answer within 1 second for 420 rows.

**Constraints**: Money is converted from decimal text to integer cents without floating-point arithmetic. No Stripe API calls and no secret keys.

**Scale/Scope**: One account, 420 rows, one endpoint, four states.

## Constitution Check

`.specify/memory/constitution.md` is still the unfilled template, so there are **no ratified principles to check against**. This gate passes only for that reason. Run `/speckit-constitution` first if principles should apply. Re-checked after design: no change.

## Columns Each State Reads

Source file: `maria_bakery_balance_transactions_sep_nov_2026.csv`. **It is not in the repo.** Column names are taken from "Maria's Bakery Balance Transactions, Sep-Nov 2026 (Stripe test mode).csv" and must be confirmed against the named file.

- **D**: used to decide the state
- **F**: used to fill a response field or message
- **V**: used only to check the data
- **–**: not read

| Column | `negative_after_refund` | `payout_scheduled` | `pending_only` | `no_payout` |
|---|---|---|---|---|
| `balance_transaction_id` | D F | D F | D F | D F |
| `account_id` | F V | F V | F V | F V |
| `created_at` | D F | D F | D F | D F |
| `available_on` | F (1) | F (1) | F | V |
| `type` | D | F | V | V |
| `source_id` | – | – | – | – |
| `amount` | V | F | V | V |
| `fee` | – | – | – | – |
| `net` | – | – | – | – |
| `currency` | V | V | V | V |
| `balance_status` | F (1) | F (1) | F V | V |
| `payout_id` | D | D F | V | V |
| `payout_status` | D | D F | D | D |
| `payout_arrival_date` | D | D F | V | V |
| `payout_failure_reason` | – | – | – | – |
| `running_available_balance` | D F | D F | D F | D F |
| `running_pending_balance` | F | F | D F | D F |
| `description` | – | – | – | – |

(1) Only when the pending balance is above 0.

The data checks run before a state is chosen, so every request loads the same 13 columns. The table shows what each state then does with them. Five columns are never read: `source_id`, `fee`, `net`, `payout_failure_reason` and `description`.

States are checked in order, so reaching a later state means the earlier tests have already run. The negative test stops at the balance when the available balance is 0 or more.

### How each column is used

| State | Rows read | What they provide |
|---|---|---|
| All | Latest row by `created_at`, then the number in `balance_transaction_id` | `running_available_balance`, `running_pending_balance` |
| All | Every row | `account_id` and `currency` checks; `payout_status` to find open payouts |
| `negative_after_refund` | Rows in date and number order | The `type` = `refund` row where `running_available_balance` last went below 0 |
| `negative_after_refund` | `type` = `payout` rows with `payout_status` = `canceled` | `created_at` and `payout_arrival_date` span the refund date |
| `payout_scheduled` | Rows with `payout_status` pending or in_transit | Earliest `payout_arrival_date`, then `payout_id` |
| `payout_scheduled` | The chosen payout's `type` = `payout` row | `amount`, reported as a positive number of cents |
| `pending_only` and others with pending money | Rows with `balance_status` = `pending` | Earliest `available_on` |

`description` is never read, so the service cannot tell a catering refund from any other refund.

## Data Readiness

Applying these rules to the files in the repo gives the following. The first two rows follow from earlier data checks, not from a run of the service.

| File | Result |
|---|---|
| Named contract file (the default) | Missing, so `data_unavailable` |
| "Maria's Bakery Balance Transactions…" | `no_matching_state`: latest row has $6,412.39 available, $242.40 pending and no open payout (tested) |
| `maria_bakery_corrected.csv` (not committed) | Invalid data expected: the latest pending balance is negative |
| `fixtures/simulated/simulated_<state>.csv` | The named state, from simulated data (tested) |

**No real data in the repo can currently produce any of the four states.**

## Processing Order

1. Read the file and run the global data checks.
2. Find the latest row and its two balances.
3. Find the next open payout and the earliest pending date.
4. Test the four states in order.
5. Fill that state's message.
6. Return the nine fields, or an error.

Field rules and checks are in [data-model.md](data-model.md). The endpoint and errors are in [contracts/payout-state-api.md](contracts/payout-state-api.md).

## Project Structure

### Documentation (this feature)

```text
specs/001-payout-state-service/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/payout-state-api.md
└── checklists/requirements.md
```

`tasks.md` is not created. It comes after approval.

### Source Code (repository root)

```text
app/
├── api/accounts/[accountId]/payout-state/route.ts
├── balance-panel.tsx       # Home panel, drawn from the response only
├── page.tsx
├── layout.tsx
└── globals.css
lib/payout-state/
├── read-transactions.ts    # load, parse and check rows
├── money.ts                # text to cents, cents to dollars
├── derive.ts               # latest row, next payout, pending date, state
├── messages.ts             # four approved templates
├── service.ts              # configured file to response
├── errors.ts
└── types.ts
tests/
├── cases.ts                # four cases and the schema validator
├── unit/                   # each rule and edge case
├── contract/               # schema and message wording
└── e2e/                    # endpoint and Home, per data file
docs/payout-states.md       # message source
payout_state_response.schema.json
```

**Structure Decision**: One Next.js app at the repo root, with the rules in `lib/` so they can be tested without a server. Existing folders stay as they are.

## Still Open

1. **Data**: the contract file `maria_bakery_balance_transactions_sep_nov_2026.csv` is missing. Until it is supplied, the default setup returns `data_unavailable`. The four cases use simulated files (D5).
2. **Messages**: Grace Liu has not confirmed the negative wording in `docs/payout-states.md`.
3. **Decisions**: the owners named in the spec have not confirmed D1 to D6.
4. **Access**: no sign-in is defined.

## Complexity Tracking

No violations to justify.
