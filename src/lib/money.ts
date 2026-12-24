// Money is a bigint of minor units. Every supported currency has two decimals.

export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "SGD", "AED"] as const;

const MAX_MINOR = BigInt("100000000000000000"); // fits comfortably in a signed 64-bit column

/** Parses "1,50,000.50" into minor units. Returns null if not a valid amount. */
export function parseMoney(input: string): bigint | null {
  const match = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(input.replace(/[,\s]/g, ""));
  if (!match) return null;
  const [, sign, whole, fraction = ""] = match;
  const minor = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  if (minor > MAX_MINOR) return null;
  return sign ? -minor : minor;
}

/** Plain decimal string, e.g. for form defaults and CSV. */
export function toMajorString(minor: bigint): string {
  const abs = minor < BigInt(0) ? -minor : minor;
  const fraction = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${minor < BigInt(0) ? "-" : ""}${abs / BigInt(100)}.${fraction}`;
}

export function formatMoney(minor: bigint, currency: string): string {
  const format = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
  });
  // Formatting a decimal string keeps full precision for large amounts.
  return format.format(toMajorString(minor) as Intl.StringNumericLiteral);
}
