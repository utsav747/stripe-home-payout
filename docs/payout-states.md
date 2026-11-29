# Payout states

**Owner of the wording**: Grace Liu

Created on 29 November 2026 from `state_messages.md`, because the response contract names this file. Three messages are unchanged. The `negative_after_refund` message is the wording proposed as D4 in the spec and approved with the plan. **Grace Liu has not yet confirmed it.** The earlier wording promised a restart date that the data does not contain.

States are checked in the order below, and the first match wins. Replace only the text in curly braces.

## Messages

| State id | Message |
|---|---|
| negative_after_refund | The catering refund left your balance at {balance}, so your payout was canceled. Payouts will resume once your balance is above {zero_amount}. |
| payout_scheduled | {payout_amount} is on its way to your bank and should arrive on {arrival_date}. No action needed. |
| pending_only | {pending_amount} is in your balance but still pending. It becomes available on {available_date}. No action needed. |
| no_payout | No payout is scheduled right now. Your available balance is {available_amount}. |

## Triggers

| State id | Trigger |
|---|---|
| negative_after_refund | A refund took the available balance below $0.00, it is still below, a payout scheduled on that date was canceled, and no payout is pending or in transit. |
| payout_scheduled | The available balance is $0.00 or more and a payout is pending or in transit. |
| pending_only | The available balance is exactly $0.00, money is pending, and no payout is pending or in transit. |
| no_payout | The available balance is $0.00 or more, nothing is pending, and no payout is pending or in transit. |

## Placeholders

| Placeholder | Value |
|---|---|
| {balance} | Available balance |
| {zero_amount} | $0.00 |
| {payout_amount} | Amount of the next payout |
| {arrival_date} | Date the next payout should reach the bank, e.g. Nov 18 |
| {pending_amount} | Pending balance |
| {available_date} | Date the first pending funds become available, e.g. Nov 18 |
| {available_amount} | Available balance |
