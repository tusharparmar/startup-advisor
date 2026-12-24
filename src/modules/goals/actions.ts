"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { assertMember, mustAffect, runAction, UserError, type FormState } from "@/lib/action";
import { db } from "@/lib/db";
import { id } from "@/lib/fields";
import { ForbiddenError } from "@/lib/workspace";
import { goalSchema, goalUpdateSchema, keyResultSchema, progressSchema } from "./schema";

export async function createGoal(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "goals", goalSchema, form, async (ws, data) => {
    if (data.ownerId) await assertMember(ws.workspaceId, data.ownerId);
    await db.goal.create({ data: { ...data, workspaceId: ws.workspaceId } });
  });
}

export async function updateGoal(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "goals", goalUpdateSchema, form, async (ws, { goalId, ...data }) => {
    if (data.ownerId) await assertMember(ws.workspaceId, data.ownerId);
    mustAffect(await db.goal.updateMany({ where: { id: goalId, workspaceId: ws.workspaceId }, data }));
  });
}

export async function deleteGoal(slug: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await runAction(slug, "goals", z.object({ goalId: id }), form, async (ws, data) => {
    mustAffect(await db.goal.deleteMany({ where: { id: data.goalId, workspaceId: ws.workspaceId } }));
  });
  if (result.ok) redirect(`/w/${slug}/goals`);
  return result;
}

export async function addKeyResult(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "goals", keyResultSchema, form, async (ws, data) => {
    // A metric reveals finance figures, so linking one needs finance access.
    if (data.metric && !ws.can("finance")) throw new ForbiddenError();
    const goal = await db.goal.count({ where: { id: data.goalId, workspaceId: ws.workspaceId } });
    if (!goal) throw new UserError("That goal no longer exists.");
    await db.keyResult.create({ data: { ...data, currentValue: data.startValue, workspaceId: ws.workspaceId } });
  });
}

export async function recordProgress(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "goals", progressSchema, form, async (ws, data) => {
    const where = { id: data.keyResultId, workspaceId: ws.workspaceId, metric: null };
    await db.$transaction(async (tx) => {
      mustAffect(await tx.keyResult.updateMany({ where, data: { currentValue: data.value } }));
      await tx.keyResultUpdate.create({
        data: { workspaceId: ws.workspaceId, keyResultId: data.keyResultId, value: data.value, note: data.note, authorName: ws.user.name },
      });
    });
  });
}

export async function deleteKeyResult(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "goals", z.object({ keyResultId: id }), form, async (ws, data) => {
    mustAffect(await db.keyResult.deleteMany({ where: { id: data.keyResultId, workspaceId: ws.workspaceId } }));
  });
}
