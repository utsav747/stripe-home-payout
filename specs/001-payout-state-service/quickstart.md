# Validation Guide

## Run the checks

```bash
npm ci
```

```bash
npm test
```

```bash
npm run test:e2e
```

`npm run test:e2e` builds the app, starts it once per data file and checks the endpoint and Home.

The four files in `fixtures/simulated/` are **simulated data**.

## The four cases

Build once. For each case, start the app with `PAYOUT_TRANSACTIONS_FILE` set to the case's file, then request `/api/accounts/acct_test_maria_bakery/payout-state`.

| Case | File |
|---|---|
| `case_negative_after_refund` | `fixtures/simulated/simulated_negative_after_refund.csv` |
| `case_payout_scheduled` | `fixtures/simulated/simulated_payout_scheduled.csv` |
| `case_pending_only` | `fixtures/simulated/simulated_pending_only.csv` |
| `case_no_payout` | `fixtures/simulated/simulated_no_payout.csv` |

Pass when each answer is 200, satisfies the schema and equals [the expected answers](spec.md#expected-answers-on-simulated-data).

Case names belong to test setup only. The service never receives them.

## Error checks

| Setup | Expected |
|---|---|
| Point at a file that does not exist | 503 `data_unavailable` |
| Request another account id | 404 `account_not_found` |
| "Maria's Bakery Balance Transactions…" file | 422 `no_matching_state` |
| A file whose latest pending balance is negative | 422 `invalid_data` (unit tests) |

## Not a fixed answer

Change one amount in a temporary copy of a case file, including the affected running balance, and confirm that the answer changes to match.

## Dataset acceptance

Before a new export is accepted as the contract file, check separately that it has 420 rows from `txn_0001` to `txn_0420`, dated 1 September to 16 November 2026, that `net` equals `amount` minus `fee`, and that the running balances follow from row to row.
