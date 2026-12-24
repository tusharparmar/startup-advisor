"use server";

import { z } from "zod";
import { mustAffect, runAction, type FormState } from "@/lib/action";
import { db } from "@/lib/db";
import { date, id } from "@/lib/fields";
import { balanceSchema, budgetSchema, transactionSchema } from "./schema";

export async function addTransaction(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", transactionSchema, form, async (ws, { amount, ...data }) => {
    await db.transaction.create({
      data: { ...data, amountMinor: amount, currency: ws.currency, workspaceId: ws.workspaceId },
    });
  });
}

export async function deleteTransaction(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", z.object({ transactionId: id }), form, async (ws, data) => {
    mustAffect(await db.transaction.deleteMany({ where: { id: data.transactionId, workspaceId: ws.workspaceId } }));
  });
}

export async function setBalance(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", balanceSchema, form, async (ws, data) => {
    const key = { workspaceId: ws.workspaceId, date: data.date };
    await db.balanceSnapshot.upsert({
      where: { workspaceId_date: key },
      create: { ...key, amountMinor: data.amount, currency: ws.currency },
      update: { amountMinor: data.amount },
    });
  });
}

export async function deleteBalance(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", z.object({ date }), form, async (ws, data) => {
    mustAffect(await db.balanceSnapshot.deleteMany({ where: { workspaceId: ws.workspaceId, date: data.date } }));
  });
}

export async function setBudget(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", budgetSchema, form, async (ws, data) => {
    const month = new Date(`${data.month}-01T00:00:00Z`);
    // Reuse an existing line whose category differs only in case.
    const existing = await db.budgetLine.findFirst({
      where: { workspaceId: ws.workspaceId, month, category: { equals: data.category, mode: "insensitive" } },
    });
    if (existing) {
      await db.budgetLine.updateMany({ where: { id: existing.id, workspaceId: ws.workspaceId }, data: { amountMinor: data.amount } });
    } else {
      await db.budgetLine.create({
        data: { workspaceId: ws.workspaceId, month, category: data.category, amountMinor: data.amount, currency: ws.currency },
      });
    }
  });
}

export async function deleteBudget(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", z.object({ lineId: id }), form, async (ws, data) => {
    mustAffect(await db.budgetLine.deleteMany({ where: { id: data.lineId, workspaceId: ws.workspaceId } }));
  });
}
