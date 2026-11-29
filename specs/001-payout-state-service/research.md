# Research and Decisions

Items marked D1 to D6 are proposals awaiting their owners.

## R1. Latest transaction (D1)
- **Decision**: Latest `created_at`, then the highest number in `balance_transaction_id`.
- **Rationale**: `created_at` has no time. The contract's ids run from `txn_0001` to `txn_0420`, which suggests a sequence, but does not promise it.
- **Alternatives**: File order (the repo file is not sorted); error on any tie (rejects ordinary days with several transactions).

## R2. Refund and canceled payout (D2)
- **Decision**: The refund is the row where the available balance last crossed below 0. The canceled payout is one created on or before that date and due on or after it.
- **Rationale**: No column links a refund to a payout.
- **Alternatives**: Any canceled payout in history (would match unrelated cancellations); a `payout_cancel` row after the refund (does not show the payout was scheduled at the time).

## R3. Unmatched situations (D3)
- **Decision**: Return an error.
- **Rationale**: The contract allows only four states and has no error state.
- **Alternatives**: Fall back to `no_payout` (breaks the schema when money is pending); add a fifth state (contract change).

## R4. Negative message (D4)
- **Decision**: "Payouts will resume once your balance is above {zero_amount}."
- **Rationale**: Meets the contract and needs no date.
- **Alternatives**: Keep `{resume_date}` (no source for it); invent a date (not derived from data).

## R5. Cases and data (D5)
- **Decision**: The file path is server configuration, defaulting to the contract file name, with no fallback. Each test case starts the same build with a different file.
- **Rationale**: One file has one latest row, so it gives one state. The rules never see a case name.
- **Alternatives**: A case parameter on the request (invites fixed answers); an as-of date (payout rows record one status each, so past states cannot be recovered).

## R6. Payout amount
- **Decision**: The absolute value of `amount` on the payout row, which must be negative.
- **Rationale**: The contract wants a positive amount from the payout row. `net` differs from `amount` in the repo file.
- **Alternatives**: `net`.

## R7. Money
- **Decision**: Convert decimal text to integer cents; reject more than two decimals.
- **Rationale**: Floating-point arithmetic can lose a cent.

## R8. Messages
- **Decision**: Four templates in code, with a test comparing them word for word to `docs/payout-states.md`.
- **Rationale**: Grace Liu's document stays the source, and wording drift fails a test.
- **Alternatives**: Parse the document on each request (formatting edits could break responses).

## R9. Tools
- **Decision**: Next.js route handler, `csv-parse`, `ajv` 2020, Vitest, Playwright.
- **Rationale**: Next.js and Playwright are required by the project; the others cover CSV quoting, the schema dialect and fast rule tests.
- **Alternatives**: Splitting lines on commas (breaks on quoted text).
