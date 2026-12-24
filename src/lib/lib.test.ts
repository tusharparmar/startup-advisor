import { describe, expect, it } from "vitest";
import { addMonths, parseDate, toDateInput, today } from "./dates";
import { formatMoney, parseMoney, toMajorString } from "./money";
import { can } from "./permissions";
import { safeNext } from "./safe-next";
import { slugify } from "./workspace-rules";

describe("money", () => {
  it("parses amounts, including Indian grouping", () => {
    expect(parseMoney("1,50,000.5")).toBe(BigInt(15000050));
    expect(parseMoney("-20")).toBe(BigInt(-2000));
    expect(parseMoney("0")).toBe(BigInt(0));
  });
  it("rejects anything else", () => {
    for (const bad of ["", "abc", "1.234", "1e5", "9999999999999999999"]) expect(parseMoney(bad)).toBeNull();
  });
  it("formats without losing precision", () => {
    expect(toMajorString(BigInt(-5))).toBe("-0.05");
    expect(formatMoney(BigInt(15000000), "INR")).toBe("₹1,50,000.00");
    expect(formatMoney(BigInt("9007199254740993"), "USD")).toBe("$90,071,992,547,409.93");
  });
});

describe("dates", () => {
  it("rejects impossible dates", () => {
    expect(parseDate("2026-02-30")).toBeNull();
    expect(parseDate("nope")).toBeNull();
  });
  it("uses India's calendar day", () => {
    expect(toDateInput(today(new Date("2026-03-31T20:00:00Z")))).toBe("2026-04-01");
  });
  it("keeps month ends from drifting", () => {
    const feb = addMonths(parseDate("2026-01-31")!, 1, 31);
    expect(toDateInput(feb)).toBe("2026-02-28");
    expect(toDateInput(addMonths(feb, 1, 31))).toBe("2026-03-31");
  });
});

describe("permissions", () => {
  it("keeps sensitive areas from members unless granted, and then read only", () => {
    expect(can("member", [], "finance", "read")).toBe(false);
    expect(can("member", ["finance"], "finance", "read")).toBe(true);
    expect(can("member", ["finance"], "finance", "write")).toBe(false);
    expect(can("member", [], "goals", "write")).toBe(true);
    expect(can("member", [], "legal", "write")).toBe(false);
    expect(can("admin", [], "salaries", "write")).toBe(true);
  });
});

describe("redirects and slugs", () => {
  it("only allows same-site paths", () => {
    expect(safeNext("/invite/abc")).toBe("/invite/abc");
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", undefined]) expect(safeNext(bad)).toBe("/");
  });
  it("builds slugs", () => {
    expect(slugify("  Chai & Code Pvt. Ltd! ")).toBe("chai-code-pvt-ltd");
  });
});
