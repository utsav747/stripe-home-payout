Work in the stripe-home-payout folder. Use "Maria's Bakery Balance Transactions, Sep-Nov 2026 (Stripe test mode).csv", "Current Dashboard Home - the 11 Panels Owners See Today.md" and fixtures/home-payout-states.json. The CSV is internally inconsistent, so take the cases and amounts from the dashboard notes and fixture, and tell me about any conflict.

Using the Stripe test key in .env as STRIPE_SECRET_KEY, create test-mode cases for Maria's four payout states, including her $4,200 payout (in transit) and the below-zero refund that canceled a payout. Reuse existing test accounts where possible and read their balances back first. If test mode can't reproduce a state, record it as "not reproduced" with the reason, and don't fake it.

Then write a payout state list with payout_scheduled, pending_only, no_payout and negative_after_refund. For each state, give what triggers it and my message for Home, copied word for word from state_messages.md. If a trigger isn't known, mark it unknown.

Save the state list to payout_states.md, the test-case record to test_cases.json and this request to prompt_note.md. Commit those three files and state_messages.md to main, then push to origin (my stripe-home-payout repo). Don't commit .env or .DS_Store.
