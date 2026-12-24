import { Prisma } from "@/generated/prisma/client";

export const INVESTOR_STAGES = {
  lead: "Lead",
  contacted: "Contacted",
  meeting: "Meeting",
  diligence: "Due diligence",
  committed: "Committed",
  passed: "Passed",
} as const;

export const HOLDER_TYPES = { founder: "Founder", investor: "Investor", employee: "Employee", esop_pool: "ESOP pool" } as const;

export function committedTotal(investors: readonly { stage: string; amountMinor: bigint | null }[]): bigint {
  return investors.reduce((sum, i) => (i.stage === "committed" ? sum + (i.amountMinor ?? BigInt(0)) : sum), BigInt(0));
}

/** Each holding as a percentage of all shares listed, as Decimals. */
export function ownership<T extends { shares: bigint }>(entries: readonly T[]) {
  const total = entries.reduce((sum, e) => sum + e.shares, BigInt(0));
  return {
    total,
    rows: entries.map((e) => ({
      ...e,
      percent: total === BigInt(0) ? new Prisma.Decimal(0) : new Prisma.Decimal(e.shares.toString()).times(100).dividedBy(total.toString()),
    })),
  };
}
