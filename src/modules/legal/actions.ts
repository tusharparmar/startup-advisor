"use server";

import { z } from "zod";
import { mustAffect, runAction, UserError, type FormState } from "@/lib/action";
import { db } from "@/lib/db";
import { id } from "@/lib/fields";
import { nextDueDate, type Repeat } from "./logic";
import { deadlineSchema, documentSchema } from "./schema";

export async function addDeadline(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "legal", deadlineSchema, form, async (ws, data) => {
    await db.deadline.create({ data: { ...data, anchorDay: data.dueDate.getUTCDate(), workspaceId: ws.workspaceId } });
  });
}

/** Completing a repeating deadline schedules the next one. */
export async function completeDeadline(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "legal", z.object({ deadlineId: id }), form, async (ws, data) => {
    const where = { id: data.deadlineId, workspaceId: ws.workspaceId, completedAt: null };
    await db.$transaction(async (tx) => {
      const found = await tx.deadline.findFirst({ where });
      // The guarded update stops a double click scheduling two follow-ups.
      const updated = await tx.deadline.updateMany({ where, data: { completedAt: new Date() } });
      if (!found || updated.count === 0) throw new UserError("That deadline is already done.");
      const next = nextDueDate(found.dueDate, found.repeat as Repeat, found.anchorDay);
      if (next) {
        const { title, category, repeat, anchorDay, notes, workspaceId } = found;
        await tx.deadline.create({ data: { title, category, repeat, anchorDay, notes, workspaceId, dueDate: next } });
      }
    });
  });
}

export async function deleteDeadline(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "legal", z.object({ deadlineId: id }), form, async (ws, data) => {
    mustAffect(await db.deadline.deleteMany({ where: { id: data.deadlineId, workspaceId: ws.workspaceId } }));
  });
}

export async function addDocument(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "legal", documentSchema, form, async (ws, data) => {
    await db.legalDocument.create({ data: { ...data, workspaceId: ws.workspaceId } });
  });
}

export async function deleteDocument(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "legal", z.object({ documentId: id }), form, async (ws, data) => {
    mustAffect(await db.legalDocument.deleteMany({ where: { id: data.documentId, workspaceId: ws.workspaceId } }));
  });
}
