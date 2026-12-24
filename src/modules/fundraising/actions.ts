"use server";

import { z } from "zod";
import { mustAffect, runAction, UserError, type FormState } from "@/lib/action";
import { DATA_ROOM } from "@/content/data-room";
import { db } from "@/lib/db";
import { id } from "@/lib/fields";
import { holdingSchema, investorSchema, investorUpdateSchema, roundSchema, roundStatusSchema } from "./schema";

export async function addRound(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "fundraising", roundSchema, form, async (ws, { target, ...data }) => {
    await db.fundingRound.create({ data: { ...data, targetMinor: target, currency: ws.currency, workspaceId: ws.workspaceId } });
  });
}

export async function setRoundStatus(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "fundraising", roundStatusSchema, form, async (ws, data) => {
    mustAffect(await db.fundingRound.updateMany({ where: { id: data.roundId, workspaceId: ws.workspaceId }, data: { status: data.status } }));
  });
}

export async function deleteRound(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "fundraising", z.object({ roundId: id }), form, async (ws, data) => {
    mustAffect(await db.fundingRound.deleteMany({ where: { id: data.roundId, workspaceId: ws.workspaceId } }));
  });
}

export async function addInvestor(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "fundraising", investorSchema, form, async (ws, { amount, ...data }) => {
    if (data.roundId) {
      const round = await db.fundingRound.count({ where: { id: data.roundId, workspaceId: ws.workspaceId } });
      if (!round) throw new UserError("Choose one of your rounds.");
    }
    await db.investor.create({ data: { ...data, amountMinor: amount, currency: ws.currency, workspaceId: ws.workspaceId } });
  });
}

export async function updateInvestor(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "fundraising", investorUpdateSchema, form, async (ws, { investorId, amount, ...data }) => {
    mustAffect(await db.investor.updateMany({ where: { id: investorId, workspaceId: ws.workspaceId }, data: { ...data, amountMinor: amount } }));
  });
}

export async function deleteInvestor(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "fundraising", z.object({ investorId: id }), form, async (ws, data) => {
    mustAffect(await db.investor.deleteMany({ where: { id: data.investorId, workspaceId: ws.workspaceId } }));
  });
}

export async function setDataRoomItem(slug: string, _: FormState, form: FormData): Promise<FormState> {
  const schema = z.object({
    itemId: id.refine((v) => DATA_ROOM.some((d) => d.id === v), "Unknown item"),
    done: z.enum(["true", "false"]),
  });
  return runAction(slug, "fundraising", schema, form, async (ws, data) => {
    const key = { workspaceId: ws.workspaceId, itemId: data.itemId };
    if (data.done === "true") {
      await db.dataRoomProgress.upsert({ where: { workspaceId_itemId: key }, create: key, update: {} });
    } else {
      await db.dataRoomProgress.deleteMany({ where: key });
    }
  });
}

export async function addHolding(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "captable", holdingSchema, form, async (ws, data) => {
    await db.capTableEntry.create({ data: { ...data, shares: BigInt(data.shares), workspaceId: ws.workspaceId } });
  });
}

export async function deleteHolding(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "captable", z.object({ entryId: id }), form, async (ws, data) => {
    mustAffect(await db.capTableEntry.deleteMany({ where: { id: data.entryId, workspaceId: ws.workspaceId } }));
  });
}
