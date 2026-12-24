import { monthStart } from "@/lib/dates";

export type Kind = "income" | "expense" | "funding";
export type Entry = { date: Date; kind: Kind; amountMinor: bigint };
export type Snapshot = { date: Date; amountMinor: bigint };

export type Burn = {
  /** Average monthly cash out minus cash in. Zero or negative means not burning. */
  netMinor: bigint;
  months: number;
  /** Based on less than 3 full months. */
  estimate: boolean;
};

export type Runway =
  | { kind: "unknown" }
  | { kind: "not-burning" }
  | { kind: "months"; months: number; estimate: boolean };

const ZERO = BigInt(0);

export function signed(entry: Entry): bigint {
  return entry.kind === "expense" ? -entry.amountMinor : entry.amountMinor;
}

/** The latest recorded balance plus everything since. Null until a balance is recorded. */
export function cashBalance(snapshots: readonly Snapshot[], entries: readonly Entry[]): bigint | null {
  if (snapshots.length === 0) return null;
  const latest = snapshots.reduce((a, b) => (b.date > a.date ? b : a));
  return entries.filter((e) => e.date > latest.date).reduce((sum, e) => sum + signed(e), latest.amountMinor);
}

/** Net burn over the last 3 full months. Money raised is excluded. */
export function netBurn(entries: readonly Entry[], today: Date): Burn | null {
  const operating = entries.filter((e) => e.kind !== "funding" && e.date <= today);
  if (operating.length === 0) return null;

  const current = monthStart(today);
  const first = operating.reduce((a, b) => (b.date < a.date ? b : a)).date;
  const fullMonths =
    (current.getUTCFullYear() - first.getUTCFullYear()) * 12 + current.getUTCMonth() - first.getUTCMonth();
  const months = Math.max(1, Math.min(3, fullMonths));

  // With no full month yet, the current month is all there is.
  const from = fullMonths === 0 ? current : monthStart(today, -months);
  const inRange = operating.filter((e) => e.date >= from && (fullMonths === 0 || e.date < current));
  const out = inRange.reduce((sum, e) => sum - signed(e), ZERO);
  return { netMinor: out / BigInt(months), months, estimate: fullMonths < 3 };
}

export function runway(balance: bigint | null, burn: Burn | null): Runway {
  if (balance === null || burn === null) return { kind: "unknown" };
  if (burn.netMinor <= ZERO) return { kind: "not-burning" };
  const tenths = balance > ZERO ? (balance * BigInt(10)) / burn.netMinor : ZERO;
  return { kind: "months", months: Number(tenths) / 10, estimate: burn.estimate };
}

export function formatRunway(value: Runway): string {
  if (value.kind === "unknown") return "—";
  if (value.kind === "not-burning") return "Not burning cash";
  return `${value.months} ${value.months === 1 ? "month" : "months"}`;
}

export type MonthTotals = { month: Date; income: bigint; expense: bigint; funding: bigint };

export function monthlyTotals(entries: readonly Entry[], today: Date, count = 6): MonthTotals[] {
  return Array.from({ length: count }, (_, i) => {
    const month = monthStart(today, i - count + 1);
    const next = monthStart(month, 1);
    const totals: MonthTotals = { month, income: ZERO, expense: ZERO, funding: ZERO };
    for (const e of entries) if (e.date >= month && e.date < next) totals[e.kind] += e.amountMinor;
    return totals;
  });
}

export type BudgetRow = { category: string; budget: bigint; actual: bigint };

/** Expense budget against actual spend for one month. Categories match ignoring case. */
export function budgetVsActual(
  lines: readonly { category: string; amountMinor: bigint }[],
  entries: readonly (Entry & { category: string })[],
  month: Date,
): BudgetRow[] {
  const next = monthStart(month, 1);
  const rows = new Map<string, BudgetRow>();
  const row = (category: string) => {
    const key = category.trim().toLowerCase();
    let found = rows.get(key);
    if (!found) rows.set(key, (found = { category, budget: ZERO, actual: ZERO }));
    return found;
  };
  for (const line of lines) row(line.category).budget += line.amountMinor;
  for (const e of entries) {
    if (e.kind === "expense" && e.date >= month && e.date < next) row(e.category).actual += e.amountMinor;
  }
  return [...rows.values()].sort((a, b) => a.category.localeCompare(b.category));
}
