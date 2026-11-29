import { PayoutStateError } from "../lib/payout-state/errors";
import { getPayoutState } from "../lib/payout-state/service";
import type { PayoutStateResponse } from "../lib/payout-state/types";
import { BalancePanel } from "./balance-panel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACCOUNT_ID = "acct_test_maria_bakery";

export default async function Home() {
  let response: PayoutStateResponse | null = null;
  try {
    response = await getPayoutState(ACCOUNT_ID);
  } catch (error) {
    if (!(error instanceof PayoutStateError)) throw error;
    console.error(`home ${error.code}: ${error.message}`);
  }

  return (
    <main>
      <h1>Home</h1>
      {response ? (
        <BalancePanel response={response} />
      ) : (
        <p className="panel" role="alert">
          Balance information is unavailable right now.
        </p>
      )}
    </main>
  );
}
