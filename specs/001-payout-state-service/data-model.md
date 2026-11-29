# Data Model

Column use by state is in [plan.md](plan.md#columns-each-state-reads).

## Balance transaction (input)

| Column | Form | Rule |
|---|---|---|
| `balance_transaction_id` | `txn_` and digits | Unique |
| `account_id` | text | One value in the file, equal to the requested account |
| `created_at`, `available_on` | YYYY-MM-DD | Valid dates |
| `type` | `charge`, `fee`, `refund`, `payout`, `payout_cancel` | Known value |
| `amount` | decimal dollars | At most two decimals |
| `currency` | `usd` | Every row |
| `balance_status` | `available`, `pending` | Known value |
| `payout_id` | text or empty | Filled when `payout_status` is filled |
| `payout_status` | empty, `pending`, `in_transit`, `paid`, `canceled`, `failed` | Known value |
| `payout_arrival_date` | YYYY-MM-DD or empty | Filled for open and canceled payouts |
| `running_available_balance`, `running_pending_balance` | decimal dollars | At most two decimals |

## Payout (derived)

All rows sharing a `payout_id`. **Open** when the status is `pending` or `in_transit`.

## Response

| Field | Derivation |
|---|---|
| `account_id` | `account_id` of the rows |
| `state` | First matching test below |
| `available_balance` | Latest row `running_available_balance`, in cents |
| `pending_balance` | Latest row `running_pending_balance`, in cents |
| `next_payout_id` | Open payout with earliest arrival date, then lowest id; else null |
| `next_payout_amount` | Minus `amount` of that payout's `payout` row, in cents; else null |
| `next_payout_arrival_date` | That payout's arrival date; else null |
| `pending_available_on` | Null if `pending_balance` is 0; else earliest `available_on` among `pending` rows |
| `message` | The state's template, filled |

## State tests, in order

Let `A` be the available balance, `P` the pending balance and `N` the next payout.

| Order | State | Test |
|---|---|---|
| 1 | `negative_after_refund` | `A < 0`, `N` is null, the last crossing below 0 is a refund, and a canceled payout spans that refund date |
| 2 | `payout_scheduled` | `A >= 0` and `N` exists |
| 3 | `pending_only` | `A = 0`, `P > 0`, `N` is null |
| 4 | `no_payout` | `A >= 0`, `P = 0`, `N` is null |
| | none | Error `no_matching_state` |

A **crossing** is a row whose running available balance is below 0 when the row before it, in date and number order, was 0 or more. For the first row, the balance before it counts as 0 or more.

## Data checks

| Id | When | Fails if |
|---|---|---|
| V1 | Always | File unreadable, empty or missing a column the service reads |
| V2 | Always | More than one `account_id` |
| V3 | Always | Any value breaks the form rules above |
| V4 | Always | Latest pending balance below 0 |
| V5 | Latest pending above 0 | No row is marked `pending` |
| V6 | A payout has an open status | The same payout also has a closed status |
| V7 | A next payout exists | Id does not match `^po_[A-Za-z0-9]+$`, it has not exactly one `payout` row, its amount is not negative, or its arrival date is empty |

A requested account that differs from the file's account is `account_not_found`.
