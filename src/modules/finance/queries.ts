import { monthStart, today } from "@/lib/dates";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/workspace";
import { budgetVsActual, cashBalance, monthlyTotals, netBurn, runway } from "./logic";

async function load(workspaceId: string) {
  const [transactions, snapshots] = await Promise.all([
    db.transaction.findMany({ where: { workspaceId }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
    db.balanceSnapshot.findMany({ where: { workspaceId }, orderBy: { date: "desc" } }),
  ]);
  return { transactions, snapshots };
}

function summarise({ transactions, snapshots }: Awaited<ReturnType<typeof load>>) {
  const balance = cashBalance(snapshots, transactions);
  const burn = netBurn(transactions, today());
  return { balance, burn, runway: runway(balance, burn) };
}

/** The one source of the headline finance numbers. */
export async function getFinanceSummary(slug: string) {
  const ws = await requireWorkspace(slug, "finance");
  return summarise(await load(ws.workspaceId));
}

export async function getFinanceOverview(slug: string) {
  const ws = await requireWorkspace(slug, "finance");
  const data = await load(ws.workspaceId);
  const month = monthStart(today());
  const lines = await db.budgetLine.findMany({ where: { workspaceId: ws.workspaceId, month }, orderBy: { category: "asc" } });
  return {
    ...summarise(data),
    ...data,
    lines,
    month,
    totals: monthlyTotals(data.transactions, today()),
    budget: budgetVsActual(lines, data.transactions, month),
  };
}
