const DOLLARS = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Converts decimal dollar text such as "-1874.55" to integer cents without
 * floating-point arithmetic. Returns null for anything else.
 */
export function parseCents(text: string): number | null {
  const match = DOLLARS.exec(text);
  if (!match) return null;
  const [, minus, whole, fraction = ""] = match;
  const cents = Number(`${whole}${fraction.padEnd(2, "0")}`);
  if (!Number.isSafeInteger(cents)) return null;
  return minus && cents !== 0 ? -cents : cents;
}

/** Formats integer cents as dollars, e.g. -187455 -> "-$1,874.55". */
export function formatUsd(cents: number): string {
  const digits = String(Math.abs(cents)).padStart(3, "0");
  const dollars = digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${cents < 0 ? "-" : ""}$${dollars}.${digits.slice(-2)}`;
}
