import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { toDateInput, today } from "@/lib/dates";
import { addTransaction, deleteTransaction, setBalance, setBudget } from "@/modules/finance/actions";
import { getFinanceOverview, getFinanceSummary } from "@/modules/finance/queries";
import { setCurrency } from "@/modules/workspace/actions";
import { addMember, form, makeWorkspace, signInAs } from "./helpers";

const entry = { date: toDateInput(today()), kind: "expense", category: "Cloud", amount: "1,000" };

describe("finance", () => {
  it("stores minor units and locks the currency afterwards", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await setBalance(ws.slug, {}, form({ date: "2026-01-01", amount: "10000" }));
    expect((await addTransaction(ws.slug, {}, form(entry))).ok).toBe(true);
    const saved = await db.transaction.findFirstOrThrow({ where: { workspaceId: ws.id } });
    expect(saved.amountMinor).toBe(BigInt(100000));
    expect((await getFinanceSummary(ws.slug)).balance).toBe(BigInt(900000));
    expect((await setCurrency(ws.slug, {}, form({ currency: "USD" }))).error).toContain("can't change");
  });

  it("keeps one budget line per category", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await setBudget(ws.slug, {}, form({ month: "2026-05", category: "Cloud", amount: "1" }));
    await setBudget(ws.slug, {}, form({ month: "2026-05", category: "cloud", amount: "2" }));
    expect(await db.budgetLine.count({ where: { workspaceId: ws.id } })).toBe(1);
  });

  it("refuses other workspaces and members without the grant", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addTransaction(ws.slug, {}, form(entry));
    const saved = await db.transaction.findFirstOrThrow({ where: { workspaceId: ws.id } });

    const other = await makeWorkspace();
    signInAs(other.owner);
    await expect(getFinanceOverview(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await addTransaction(ws.slug, {}, form(entry))).error).toBeDefined();
    expect((await deleteTransaction(other.slug, {}, form({ transactionId: saved.id }))).error).toBeDefined();

    signInAs((await addMember(ws.id, "member")).user);
    await expect(getFinanceOverview(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await addTransaction(ws.slug, {}, form(entry))).error).toBeDefined();

    // A grant lets a member look, not change.
    signInAs((await addMember(ws.id, "member", ["finance"])).user);
    expect((await getFinanceOverview(ws.slug)).transactions).toHaveLength(1);
    expect((await deleteTransaction(ws.slug, {}, form({ transactionId: saved.id }))).error).toBeDefined();
    expect(await db.transaction.count({ where: { id: saved.id } })).toBe(1);
  });
});
