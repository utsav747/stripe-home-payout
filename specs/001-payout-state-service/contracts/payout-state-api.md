# API Contract: Payout State

## Request

```text
GET /api/accounts/{account_id}/payout-state
```

No body and no query parameters. Responses are not cached.

## Success: 200

The body is one `PayoutStateResponse`, defined in [the response contract](../../../payout_state_response.schema.json). That file is the only definition of the body and is not copied here.

Example from **simulated** data:

```json
{
  "account_id": "acct_test_maria_bakery",
  "state": "payout_scheduled",
  "available_balance": 31240,
  "pending_balance": 0,
  "next_payout_id": "po_0069",
  "next_payout_amount": 420000,
  "next_payout_arrival_date": "2026-11-18",
  "pending_available_on": null,
  "message": "$4,200.00 is on its way to your bank and should arrive on Nov 18. No action needed."
}
```

## Errors

The response contract defines success only. These error responses were approved with the plan.

| Status | `error` | Meaning |
|---|---|---|
| 404 | `account_not_found` | The data is for another account |
| 422 | `invalid_data` | A data check failed |
| 422 | `no_matching_state` | None of the four tests matched |
| 503 | `data_unavailable` | The file is missing or unreadable |

```json
{ "error": "no_matching_state" }
```

Error bodies contain no balances. Detail goes to the server log.

## Configuration

| Setting | Meaning | Default |
|---|---|---|
| `PAYOUT_TRANSACTIONS_FILE` | Path of the file to read | `maria_bakery_balance_transactions_sep_nov_2026.csv` |

## Access

No sign-in is defined. Do not expose the endpoint publicly without one.
