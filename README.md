# stripe-home-payout

A Next.js service that works out one account's payout state from its balance transactions, and the Home balance panel that shows it. Spec and plan: [specs/001-payout-state-service](specs/001-payout-state-service/spec.md).

> **Data status:** the contract file `maria_bakery_balance_transactions_sep_nov_2026.csv` is not in this repository. By default the service returns `data_unavailable`. The files in `fixtures/simulated/` are made-up test data, not Maria's records.

## Run

Requires Node.js 22.12 or newer.

```bash
npm ci
```

```bash
PAYOUT_TRANSACTIONS_FILE=fixtures/simulated/simulated_payout_scheduled.csv npm run dev
```

- Home: `http://localhost:3000/`
- Service: `GET /api/accounts/acct_test_maria_bakery/payout-state`

## Check

```bash
npm test
```

```bash
npm run test:e2e
```

```bash
npm run typecheck
```

The service has no sign-in. Do not expose it publicly.
