import { formatShortDate } from "../lib/payout-state/messages";
import { formatUsd } from "../lib/payout-state/money";
import type { PayoutStateResponse } from "../lib/payout-state/types";

/** Panel 1 of Home. Everything it shows comes from the response object. */
export function BalancePanel({ response }: { response: PayoutStateResponse }) {
  const negative = response.state === "negative_after_refund";
  return (
    <section
      className={negative ? "panel alert" : "panel"}
      aria-labelledby="balance-title"
      data-state={response.state}
    >
      <h2 id="balance-title">Balance</h2>
      <dl className="money">
        <div>
          <dt>Available</dt>
          <dd data-field="available_balance">{formatUsd(response.available_balance)}</dd>
        </div>
        <div>
          <dt>Pending</dt>
          <dd data-field="pending_balance">{formatUsd(response.pending_balance)}</dd>
        </div>
        <div>
          <dt>Next payout</dt>
          {response.next_payout_amount !== null && response.next_payout_arrival_date !== null ? (
            <dd data-field="next_payout_amount">
              {formatUsd(response.next_payout_amount)}{" "}
              <span data-field="next_payout_arrival_date">
                {`Arrives ${formatShortDate(response.next_payout_arrival_date)}`}
              </span>
            </dd>
          ) : (
            <dd className={negative ? "canceled" : "none"} data-field="next_payout_amount">
              {negative ? "Canceled" : "No upcoming payouts"}
            </dd>
          )}
        </div>
      </dl>
      <p className="message" data-field="message">
        {response.message}
      </p>
    </section>
  );
}
