import { HTTP_STATUS, PayoutStateError } from "../../../../../lib/payout-state/errors";
import { getPayoutState } from "../../../../../lib/payout-state/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

export async function GET(_request: Request, context: { params: Promise<{ accountId: string }> }) {
  const { accountId } = await context.params;
  try {
    return Response.json(await getPayoutState(accountId), { headers: HEADERS });
  } catch (error) {
    if (!(error instanceof PayoutStateError)) throw error;
    console.error(`payout-state ${error.code}: ${error.message}`);
    return Response.json({ error: error.code }, { status: HTTP_STATUS[error.code], headers: HEADERS });
  }
}
