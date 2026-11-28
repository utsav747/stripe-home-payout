# Payout state list

Messages are copied word for word from state_messages.md. Test-mode details are in test_cases.json.

## payout_scheduled

**Trigger:** A payout is on its way to the bank. The dashboard notes show $4,200.00 as "In transit" with $312.40 available.

**Message for Home:** {payout_amount} is on its way to your bank and should arrive on {arrival_date}. No action needed.

**Test-mode case:** Not reproduced

## pending_only

**Trigger:** Money is pending, $0.00 is available and there is no upcoming payout.

**Message for Home:** {pending_amount} is in your balance but still pending. It becomes available on {available_date}. No action needed.

**Test-mode case:** Reproduced

## no_payout

**Trigger:** No upcoming payout. The cause is unknown.

**Message for Home:** No payout is scheduled right now. Your available balance is {available_amount}.

**Test-mode case:** Not reproduced

## negative_after_refund

**Trigger:** The catering refund takes the balance below zero and the payout is canceled.

**Message for Home:** The catering refund left your balance at {balance}, so your payout was canceled. Payouts should restart on {resume_date} if your balance is above {zero_amount}.

**Test-mode case:** Not reproduced (refund and negative balance exist; canceled payout does not)
