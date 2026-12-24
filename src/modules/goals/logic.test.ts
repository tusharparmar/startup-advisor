import { describe, expect, it } from "vitest";
import { parseDate } from "@/lib/dates";
import { goalProgress, isOverdue, keyResultProgress, metricProgress } from "./logic";

describe("progress", () => {
  it("works upwards and downwards and stays within 0–100", () => {
    expect(keyResultProgress(0, 10, 5)).toBe(50);
    expect(keyResultProgress(10, 0, 8)).toBe(20);
    expect(keyResultProgress(0, 10, -3)).toBe(0);
    expect(keyResultProgress(0, 10, 30)).toBe(100);
    expect(keyResultProgress(5, 5, 5)).toBe(100);
    expect(keyResultProgress(5, 5, 4)).toBe(0);
  });
  it("treats not burning cash as meeting a longer-runway target", () => {
    expect(metricProgress(6, 18, { value: null, notBurning: true, text: "" })).toBe(100);
    expect(metricProgress(6, 18, { value: null, text: "" })).toBeNull();
  });
  it("averages only known values", () => {
    expect(goalProgress([50, null, 100])).toBe(75);
    expect(goalProgress([])).toBeNull();
  });
  it("is overdue only while open and past due", () => {
    const today = parseDate("2026-05-01")!;
    const dueDate = parseDate("2026-04-30")!;
    expect(isOverdue({ status: "on_track", dueDate }, today)).toBe(true);
    expect(isOverdue({ status: "achieved", dueDate }, today)).toBe(false);
    expect(isOverdue({ status: "on_track", dueDate: today }, today)).toBe(false);
  });
});
