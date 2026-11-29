# Feature Specification: Payout State Service

**Feature Branch**: none (no branch hook is configured; work is on `main`)

**Created**: 2026-11-29

**Status**: Approved with the plan on 2026-11-29 and built. D1 to D6 are accepted for the build; their named owners have not yet confirmed them.

**Input**: User description: "Use GitHub Spec Kit in this repo to write a spec for the payout state service. Work from docs/payout-states.md, my home screen design and payout_state_response.schema.json. Four payout states, checked in this order, first match wins: negative_after_refund, payout_scheduled, pending_only, no_payout. Each state returns the nine fields in the schema, with amounts in integer USD cents. Write the spec, then the plan. Then stop."

## Source Documents

| Source | File | Note |
|---|---|---|
| States and messages | [docs/payout-states.md](../../docs/payout-states.md) | Did not exist when this spec was drafted. Created at build from [state_messages.md](../../state_messages.md), with the D4 wording. Grace Liu has not confirmed it. |
| Home screen design | [mockups/](../../mockups/) `home-payday*.html` and "From hidden balance to payout clarity.pdf" | Assumed to be the latest design. |
| Response contract | [payout_state_response.schema.json](../../payout_state_response.schema.json) | Version 1.0.0, copied unchanged from the supplied contract. |

Where another document and the response contract disagree, this spec follows the contract.

## User Scenarios & Testing *(mandatory)*

The user is Maria, who owns a bakery and needs to know on payday whether money is on its way. Home asks the service for one account's payout state and shows only what the answer contains.

Priority follows the evaluation order. All four stories are required.

Amounts and dates in the examples come from **simulated** data in `fixtures/simulated/`. They are not Maria's records.

### User Story 1 - Explain a payout canceled by a refund (Priority: P1)

After the catering refund, Maria sees that her balance is below zero, that the payout was canceled because of the refund, and when payouts can start again.

**Why this priority**: A negative balance with no explanation is the most alarming situation, and it is checked first.

**Independent Test**: Provide data where a refund takes the available balance below $0 while a payout is scheduled and that payout is then canceled. Check the answer.

**Acceptance Scenarios**:

1. **Given** a refund took the available balance from $0.00 or more to below $0, the balance is still below $0, a payout scheduled at that time is canceled, and no payout is open, **When** Home asks, **Then** the state is `negative_after_refund`, the available balance is negative and the three next payout fields are empty.
2. **Given** the simulated case, **When** Home asks, **Then** the available balance is -187455 and the message names -$1,874.55.
3. **Given** the balance is below $0 but no payout was canceled, **When** Home asks, **Then** the service reports that no state matches.

---

### User Story 2 - Show the payout on its way (Priority: P2)

Maria sees the amount of her next payout and the date it should arrive, with no clicks.

**Why this priority**: It answers the main payday question.

**Independent Test**: Provide data with an available balance of $0 or more and one payout that is pending or in transit.

**Acceptance Scenarios**:

1. **Given** an available balance of $312.40 and a $4,200.00 payout in transit arriving 18 November 2026, **When** Home asks, **Then** the state is `payout_scheduled`, the amount is 420000 and the arrival date is 2026-11-18.
2. **Given** two open payouts, **When** Home asks, **Then** the one with the earlier arrival date is the next payout.
3. **Given** the only payouts are paid, canceled or failed, **When** Home asks, **Then** the state is not `payout_scheduled`.

---

### User Story 3 - Show that the money is pending, not gone (Priority: P3)

Maria sees $0.00 available beside the amount still pending and the date it starts to become available.

**Why this priority**: Without it, the money looks lost.

**Independent Test**: Provide data with exactly $0.00 available, pending money and no open payout.

**Acceptance Scenarios**:

1. **Given** $0.00 available, $1,250.00 pending until 18 November 2026 and no open payout, **When** Home asks, **Then** the state is `pending_only`, the pending balance is 125000 and the pending date is 2026-11-18.
2. **Given** several pending transactions with different dates, **When** Home asks, **Then** the pending date is the earliest of them.
3. **Given** $0.01 available and pending money and no open payout, **When** Home asks, **Then** the service reports that no state matches.

---

### User Story 4 - Say that nothing is scheduled (Priority: P4)

Maria sees that no payout is scheduled and how much is available.

**Why this priority**: It is the quietest situation and is checked last.

**Independent Test**: Provide data with an available balance of $0 or more, nothing pending and no open payout.

**Acceptance Scenarios**:

1. **Given** $85.00 available, nothing pending and no open payout, **When** Home asks, **Then** the state is `no_payout`, the available balance is 8500 and the message names $85.00.
2. **Given** $0.00 available, nothing pending and no open payout, **When** Home asks, **Then** the state is `no_payout`.

### Edge Cases

| Situation | Required result |
|---|---|
| Available above $0, pending above $0, no open payout | No state matches. The contract does not cover this (D3). |
| Available below $0 and any condition of `negative_after_refund` is missing | No state matches. |
| Available below $0 with another payout still open | No state matches, because the contract does not allow a next payout in the negative state. |
| Several transactions share the latest date | The one with the highest transaction number is the latest (D1). |
| Two open payouts share the earliest arrival date | The lower payout id wins, compared as text. |
| An open payout's arrival date has passed | It is still the next payout, with the date as recorded. |
| The same payout is recorded as both open and closed | Data is invalid. |
| Pending balance above $0 but no pending transaction | Data is invalid. |
| Pending balance of 0 while some transactions are marked pending | The pending date is empty, as the contract requires. |
| Earliest pending date is on or before the latest transaction date | It is reported as recorded. |
| Pending balance below $0 | Data is invalid. |
| Account not found in the data, or more than one account in it | Error. No state is returned. |
| Data is missing or cannot be read | Error. No state is returned. |

## Requirements *(mandatory)*

### Functional Requirements

**Answer**

- **FR-001**: The service MUST return, for one account, an answer with exactly the nine contract fields and no others.
- **FR-002**: The service MUST work out every value from the balance transaction data. It MUST NOT choose a result by case name, test name or account name.
- **FR-003**: All amounts MUST be whole US cents, converted exactly from the recorded dollar values.
- **FR-004**: Every answer MUST satisfy the response contract.

**Values shared by all states**

- **FR-005**: The latest transaction MUST be the one with the latest creation date, then the highest transaction number.
- **FR-006**: The available and pending balances MUST be the running balances recorded on the latest transaction. The service MUST NOT recalculate them.
- **FR-007**: A payout is open when its status is pending or in transit. The next payout MUST be the open payout with the earliest arrival date.
- **FR-008**: The next payout's id, positive amount and arrival date MUST all be filled in, or all be empty. The amount MUST come from the payout's own transaction.
- **FR-009**: The pending date MUST be empty when the pending balance is 0, and otherwise the earliest availability date among transactions still marked pending.

**State selection**

- **FR-010**: The service MUST check states in this order and return the first that matches: `negative_after_refund`, `payout_scheduled`, `pending_only`, `no_payout`.
- **FR-011**: `negative_after_refund` matches when all of these hold:
  1. The available balance is below 0.
  2. The most recent move of the available balance from 0 or more to below 0 was on a refund, and it has stayed below 0 since.
  3. A canceled payout was scheduled when that refund happened: created on or before the refund date, with an arrival date on or after it (D2).
  4. No payout is open.
- **FR-012**: `payout_scheduled` matches when the available balance is 0 or more and an open payout exists.
- **FR-013**: `pending_only` matches when the available balance is exactly 0, the pending balance is above 0 and no payout is open.
- **FR-014**: `no_payout` matches when the available balance is 0 or more, the pending balance is 0 and no payout is open.
- **FR-015**: When no state matches, the service MUST return an error and no answer. It MUST NOT guess or pick the nearest state.

**Messages**

- **FR-016**: Each message MUST be the approved text for its state, word for word, with only the bracketed placeholders replaced.
- **FR-017**: Money in messages MUST be dollars with two decimals and thousands separators, with the minus sign before the dollar sign (-$1,874.55). Dates MUST read as short month and day (Nov 18), as in the design.
- **FR-018**: No message may contain an unfilled placeholder or curly brace.
- **FR-019**: The `negative_after_refund` message MUST say the payout was canceled because of the refund and that payouts resume once the balance is above $0.

**Safety**

- **FR-020**: Data that fails a check listed under Edge Cases MUST produce an error, never a partial answer.
- **FR-021**: The service MUST only read the data. It MUST NOT change it or move money.

**Home**

- **FR-022**: The first panel of Home MUST show the available balance, pending balance, next payout and message, using only what the answer holds. When there is an error it MUST show no figures.

### Response by State

| Field | `negative_after_refund` | `payout_scheduled` | `pending_only` | `no_payout` |
|---|---|---|---|---|
| `account_id` | Account in the data | Account in the data | Account in the data | Account in the data |
| `state` | `negative_after_refund` | `payout_scheduled` | `pending_only` | `no_payout` |
| `available_balance` | Below 0 | 0 or more | Exactly 0 | 0 or more |
| `pending_balance` | 0 or more | 0 or more | Above 0 | Exactly 0 |
| `next_payout_id` | null | Filled | null | null |
| `next_payout_amount` | null | Filled, above 0 | null | null |
| `next_payout_arrival_date` | null | Filled | null | null |
| `pending_available_on` | Date if pending above 0, else null | Date if pending above 0, else null | Filled | null |
| `message` | Negative message | Scheduled message | Pending message | No payout message |

### Messages

| State | Message | Placeholder values |
|---|---|---|
| `negative_after_refund` | **Proposed (D4)**: "The catering refund left your balance at {balance}, so your payout was canceled. Payouts will resume once your balance is above {zero_amount}." | `balance`: available balance; `zero_amount`: $0.00 |
| `payout_scheduled` | "{payout_amount} is on its way to your bank and should arrive on {arrival_date}. No action needed." | `payout_amount`: next payout amount; `arrival_date`: its arrival date |
| `pending_only` | "{pending_amount} is in your balance but still pending. It becomes available on {available_date}. No action needed." | `pending_amount`: pending balance; `available_date`: pending date |
| `no_payout` | "No payout is scheduled right now. Your available balance is {available_amount}." | `available_amount`: available balance |

The current approved negative message reads "Payouts should restart on {resume_date} if your balance is above {zero_amount}." Neither the contract nor the data provides a restart date.

### Expected Answers on Simulated Data

| Field | negative_after_refund | payout_scheduled | pending_only | no_payout |
|---|---|---|---|---|
| `account_id` | `acct_test_maria_bakery` | `acct_test_maria_bakery` | `acct_test_maria_bakery` | `acct_test_maria_bakery` |
| `available_balance` | -187455 | 31240 | 0 | 8500 |
| `pending_balance` | 0 | 0 | 125000 | 0 |
| `next_payout_id` | null | `po_0069` | null | null |
| `next_payout_amount` | null | 420000 | null | null |
| `next_payout_arrival_date` | null | 2026-11-18 | null | null |
| `pending_available_on` | null | null | 2026-11-18 | null |

Expected messages:

- `negative_after_refund`: "The catering refund left your balance at -$1,874.55, so your payout was canceled. Payouts will resume once your balance is above $0.00."
- `payout_scheduled`: "$4,200.00 is on its way to your bank and should arrive on Nov 18. No action needed."
- `pending_only`: "$1,250.00 is in your balance but still pending. It becomes available on Nov 18. No action needed."
- `no_payout`: "No payout is scheduled right now. Your available balance is $85.00."

### Key Entities

- **Balance transaction**: One movement on the account (sale, fee, refund, payout or canceled payout), with its dates, amounts, status and the running balances after it.
- **Payout**: Money sent to the bank, with an id, amount, status and arrival date.
- **Payout state answer**: The nine-field result for one account.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All four cases return the expected state and field values, with 0 differences from the tables above.
- **SC-002**: 100% of answers satisfy the response contract.
- **SC-003**: The same data produces the same answer on every request.
- **SC-004**: 0 answers are returned for data that matches no state or fails a data check.
- **SC-005**: Maria can read the balance, the next payout and its message at the top of Home with 0 clicks (today it takes 4).
- **SC-006**: An answer is ready within 1 second for a file of 420 transactions.

## Open Decisions

The plan was approved on 2026-11-29, which accepted these proposals. Each owner should still confirm.

| Id | Question | Proposal | Owner |
|---|---|---|---|
| D1 | Which transaction is latest when dates tie? | Highest transaction number | Tomas Herrera, Keiko Sato |
| D2 | How is a refund linked to a canceled payout? No field links them. | The payout was scheduled on the refund date (FR-011) | Tomas Herrera, Keiko Sato |
| D3 | What happens when no state matches? | Error, with no answer | Daniel Okafor |
| D4 | What does the negative message say about restarting? | The proposed wording, with no date | Grace Liu |
| D5 | The contract names `maria_bakery_balance_transactions_sep_nov_2026.csv`, which is not in the repo. How are four cases tested from one file? | One file per case, same columns, simulated until a valid export exists | Daniel Okafor |
| D6 | The pending message says the whole pending amount arrives on the earliest date. Is that acceptable? | Keep the approved text for now | Grace Liu |

## Design Differences

Home was built to show only what the answer holds, so it differs from the design here. Dashboard Engineering should confirm.

| Design shows | Built Home shows |
|---|---|
| Pending as "—" ("Amount not known") in three states | The pending amount, including $0.00 |
| An "In transit" label beside the payout | No label, because the answer has no payout status |
| "Canceled" under Next payout | "Canceled", taken from the state |
| The arrival date only inside the message | The date beside the amount, as the contract expects |
| Restart date "Dec 4" | No restart date |
| Ten other panels and the sidebar | Only the balance panel |

## Assumptions

- The data is a snapshot, and its latest transaction represents the present.
- One data file describes one account.
- The service checks only the values it needs. Auditing the whole ledger (for example, `net` against `amount` and `fee`) is outside the service.
- Transactions in currencies other than US dollars are invalid.
- Sign-in and permissions are not defined by the contract and are out of scope. The service must not be exposed publicly without them.
- Home consists of the balance panel only. The other panels and any connection to Stripe are out of scope.
- The negative message keeps the words "catering refund", although the rules apply to any refund.
