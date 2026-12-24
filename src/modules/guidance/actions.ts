"use server";

import { z } from "zod";
import { runAction, UserError, type FormState } from "@/lib/action";
import { ITEMS } from "@/content/checklists";
import { db } from "@/lib/db";
import { id } from "@/lib/fields";

const itemId = id.refine((value) => ITEMS.has(value), "Unknown checklist item");

export async function setItemDone(slug: string, _: FormState, form: FormData): Promise<FormState> {
  const schema = z.object({ itemId, done: z.enum(["true", "false"]) });
  return runAction(slug, "guidance", schema, form, async (ws, data) => {
    const key = { workspaceId: ws.workspaceId, itemId: data.itemId };
    if (data.done === "true") {
      await db.checklistProgress.upsert({
        where: { workspaceId_itemId: key },
        create: { ...key, completedBy: ws.user.name },
        update: {},
      });
    } else {
      await db.checklistProgress.deleteMany({ where: key });
    }
  });
}

export async function makeGoal(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "goals", z.object({ itemId }), form, async (ws, data) => {
    const item = ITEMS.get(data.itemId);
    if (!item) throw new UserError("Unknown checklist item");
    const key = { workspaceId: ws.workspaceId, checklistItemId: item.id };
    await db.goal.upsert({
      where: { workspaceId_checklistItemId: key },
      create: { ...key, title: item.title, description: item.why, module: item.module === "general" ? null : item.module },
      update: {},
    });
  });
}
