import { describe, expect, it } from "vitest";
import { parseDate } from "@/lib/dates";
import { budgetVsActual, cashBalance, formatRunway, netBurn, runway, type Entry, type Kind } from "./logic";

const d = (text: string) => parseDate(text)!;
const entry = (date: string, kind: Kind, amount: number): Entry => ({ date: d(date), kind, amountMinor: BigInt(amount) });
const today = d("2026-04-15");

describe("cashBalance", () => {
  it("is unknown until a balance is recorded", () => {
    expect(cashBalance([], [entry("2026-01-01", "income", 10)])).toBeNull();
  });
  it("adds only entries after the latest balance", () => {
    const snapshots = [{ date: d("2026-01-01"), amountMinor: BigInt(1) }, { date: d("2026-03-01"), amountMinor: BigInt(1000) }];
    const entries = [entry("2026-03-01", "expense", 999), entry("2026-03-02", "expense", 100), entry("2026-03-03", "funding", 500)];
    expect(cashBalance(snapshots, entries)).toBe(BigInt(1400));
  });
});

describe("netBurn", () => {
  it("averages the last 3 full months, ignoring money raised and the current month", () => {
    const burn = netBurn(
      [
        entry("2025-12-10", "expense", 9999),
        entry("2026-01-10", "expense", 300),
        entry("2026-02-10", "expense", 600),
        entry("2026-02-11", "income", 300),
        entry("2026-03-10", "expense", 300),
        entry("2026-03-11", "funding", 100000),
        entry("2026-04-02", "expense", 5000),
      ],
      today,
    );
    expect(burn).toEqual({ netMinor: BigInt(300), months: 3, estimate: false });
  });
  it("labels short histories as estimates", () => {
    expect(netBurn([entry("2026-03-10", "expense", 200)], today)).toEqual({ netMinor: BigInt(200), months: 1, estimate: true });
    expect(netBurn([entry("2026-04-10", "expense", 50)], today)).toEqual({ netMinor: BigInt(50), months: 1, estimate: true });
  });
  it("has nothing to say without income or expenses", () => {
    expect(netBurn([], today)).toBeNull();
    expect(netBurn([entry("2026-03-10", "funding", 1)], today)).toBeNull();
  });
});

describe("runway", () => {
  const burn = (net: number) => ({ netMinor: BigInt(net), months: 3, estimate: false });
  it("divides cash by burn", () => {
    expect(runway(BigInt(1000), burn(300))).toEqual({ kind: "months", months: 3.3, estimate: false });
  });
  it("never shows infinity or a negative number", () => {
    expect(formatRunway(runway(BigInt(1000), burn(0)))).toBe("Not burning cash");
    expect(formatRunway(runway(BigInt(1000), burn(-5)))).toBe("Not burning cash");
    expect(formatRunway(runway(BigInt(-10), burn(5)))).toBe("0 months");
  });
  it("is unknown with missing data", () => {
    expect(runway(null, burn(1)).kind).toBe("unknown");
    expect(runway(BigInt(1), null).kind).toBe("unknown");
  });
});

describe("budgetVsActual", () => {
  it("matches categories ignoring case and only counts this month's expenses", () => {
    const rows = budgetVsActual(
      [{ category: "Cloud", amountMinor: BigInt(100) }],
      [
        { ...entry("2026-04-01", "expense", 40), category: "cloud" },
        { ...entry("2026-03-31", "expense", 70), category: "cloud" },
        { ...entry("2026-04-02", "income", 70), category: "cloud" },
      ],
      d("2026-04-01"),
    );
    expect(rows).toEqual([{ category: "Cloud", budget: BigInt(100), actual: BigInt(40) }]);
  });
});
