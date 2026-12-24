import { formatRunway, type Burn, type Runway } from "@/modules/finance/logic";

export const METRICS = {
  runway_months: "Runway (months)",
  cash_balance: "Cash balance",
  net_burn: "Monthly net burn",
} as const;
export type Metric = keyof typeof METRICS;

export function isMetric(value: string | null): value is Metric {
  return value !== null && value in METRICS;
}

export type MetricReading = { value: number | null; text: string; notBurning?: boolean };

export function readMetric(
  metric: Metric,
  summary: { balance: bigint | null; burn: Burn | null; runway: Runway },
  money: (minor: bigint) => string,
): MetricReading {
  if (metric === "runway_months") {
    const r = summary.runway;
    return {
      value: r.kind === "months" ? r.months : null,
      notBurning: r.kind === "not-burning",
      text: formatRunway(r) + (r.kind === "months" && r.estimate ? " (estimate)" : ""),
    };
  }
  const minor = metric === "cash_balance" ? summary.balance : summary.burn && (summary.burn.netMinor > BigInt(0) ? summary.burn.netMinor : BigInt(0));
  if (minor === null) return { value: null, text: "No data yet" };
  return { value: Number(minor) / 100, text: money(minor) };
}

/** 0–100 from start towards target; works whether the target is higher or lower. */
export function keyResultProgress(start: number, target: number, current: number): number {
  if (target === start) return current === target ? 100 : 0;
  const ratio = (current - start) / (target - start);
  return Math.round(Math.min(1, Math.max(0, ratio)) * 100);
}

export function metricProgress(start: number, target: number, reading: MetricReading): number | null {
  // Unlimited runway meets any target to lengthen it.
  if (reading.notBurning) return target >= start ? 100 : 0;
  return reading.value === null ? null : keyResultProgress(start, target, reading.value);
}

/** Average of the key results that have a value. Null when none do. */
export function goalProgress(values: readonly (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null;
}

export type GoalStatus = "on_track" | "at_risk" | "off_track" | "achieved" | "dropped";

export const STATUS_LABELS: Record<GoalStatus, string> = {
  on_track: "On track",
  at_risk: "At risk",
  off_track: "Off track",
  achieved: "Achieved",
  dropped: "Dropped",
};

const isOpen = (status: GoalStatus) => status !== "achieved" && status !== "dropped";

export function isOverdue(goal: { status: GoalStatus; dueDate: Date | null }, today: Date): boolean {
  return isOpen(goal.status) && goal.dueDate !== null && goal.dueDate < today;
}

export function needsAttention(goal: { status: GoalStatus; dueDate: Date | null }, today: Date): boolean {
  return goal.status === "at_risk" || goal.status === "off_track" || isOverdue(goal, today);
}
