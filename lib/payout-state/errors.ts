export type PayoutStateErrorCode =
  | "account_not_found"
  | "invalid_data"
  | "no_matching_state"
  | "data_unavailable";

export const HTTP_STATUS: Record<PayoutStateErrorCode, number> = {
  account_not_found: 404,
  invalid_data: 422,
  no_matching_state: 422,
  data_unavailable: 503,
};

/** `message` holds detail for the server log. Only `code` is sent to callers. */
export class PayoutStateError extends Error {
  constructor(
    readonly code: PayoutStateErrorCode,
    detail: string,
  ) {
    super(detail);
    this.name = "PayoutStateError";
  }
}
