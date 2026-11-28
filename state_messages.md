# Home payout messages

Copy each message word for word. Replace only the text in curly braces.

## Messages

| State id | Message |
|---|---|
| payout_scheduled | {payout_amount} is on its way to your bank and should arrive on {arrival_date}. No action needed. |
| pending_only | {pending_amount} is in your balance but still pending. It becomes available on {available_date}. No action needed. |
| no_payout | No payout is scheduled right now. Your available balance is {available_amount}. |
| negative_after_refund | The catering refund left your balance at {balance}, so your payout was canceled. Payouts should restart on {resume_date} if your balance is above {zero_amount}. |

## Placeholders

| Placeholder | Value |
|---|---|
| {payout_amount} | Amount of the payout |
| {arrival_date} | Date the payout should reach the bank |
| {pending_amount} | Pending balance |
| {available_date} | Date the pending balance becomes available |
| {available_amount} | Available balance in the no_payout state |
| {balance} | Available balance in the negative_after_refund state |
| {resume_date} | Date payouts should restart |
| {zero_amount} | Zero in the account currency ($0.00) |
