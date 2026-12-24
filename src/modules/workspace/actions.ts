"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { runAction, UserError, type FormState } from "@/lib/action";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { id } from "@/lib/fields";
import { CURRENCIES } from "@/lib/money";
import { GRANTABLE } from "@/lib/permissions";
import { getSessionUser } from "@/lib/session";
import { findWorkspace, ForbiddenError, type WorkspaceContext } from "@/lib/workspace";

const stageSchema = z.object({ stage: z.enum(["idea", "mvp", "launch", "growth"]) });

/** Changing stage keeps all checklist progress. */
export async function setStage(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "guidance", stageSchema, form, async (ws, data) => {
    if (ws.role === "member") throw new ForbiddenError();
    await db.workspaceProfile.upsert({
      where: { workspaceId: ws.workspaceId },
      create: { workspaceId: ws.workspaceId, stage: data.stage },
      update: { stage: data.stage },
    });
  });
}

async function hasMoney(workspaceId: string): Promise<boolean> {
  const where = { workspaceId };
  const counts = await Promise.all([
    db.transaction.count({ where }),
    db.balanceSnapshot.count({ where }),
    db.budgetLine.count({ where }),
    db.fundingRound.count({ where }),
    db.investor.count({ where: { ...where, amountMinor: { not: null } } }),
    db.person.count({ where: { ...where, monthlySalaryMinor: { not: null } } }),
  ]);
  return counts.some((n) => n > 0);
}

export async function setCurrency(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "finance", z.object({ currency: z.enum(CURRENCIES) }), form, async (ws, data) => {
    if (ws.role !== "owner") throw new ForbiddenError();
    if (data.currency !== ws.currency && (await hasMoney(ws.workspaceId))) {
      throw new UserError("The currency can't change once amounts have been recorded.");
    }
    await db.workspaceProfile.upsert({
      where: { workspaceId: ws.workspaceId },
      create: { workspaceId: ws.workspaceId, currency: data.currency },
      update: { currency: data.currency },
    });
  });
}

/** Member management is for owners only. */
async function ownerAction<S extends z.ZodType>(
  slug: string,
  schema: S,
  form: FormData,
  handler: (ws: WorkspaceContext, data: z.output<S>) => Promise<void>,
): Promise<FormState> {
  const user = await getSessionUser();
  const ws = user && (await findWorkspace(slug, user.id));
  if (ws?.role !== "owner") return { error: new ForbiddenError().message };
  return runAction(slug, "goals", schema, form, async (context, data) => {
    try {
      await handler(context, data);
    } catch (error) {
      // Better Auth's errors carry messages meant for users.
      if (error instanceof Error && error.name === "APIError") throw new UserError(error.message);
      throw error;
    }
  });
}

const inviteSchema = z.object({ email: z.email("Enter a valid email"), role: z.enum(["admin", "member"]) });

export async function inviteMember(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return ownerAction(slug, inviteSchema, form, async (ws, data) => {
    await auth.api.createInvitation({
      body: { email: data.email, role: data.role, organizationId: ws.workspaceId },
      headers: await headers(),
    });
  });
}

export async function cancelInvitation(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return ownerAction(slug, z.object({ invitationId: id }), form, async (ws, data) => {
    const found = await db.invitation.count({ where: { id: data.invitationId, organizationId: ws.workspaceId } });
    if (!found) throw new UserError("That invitation no longer exists.");
    await auth.api.cancelInvitation({ body: { invitationId: data.invitationId }, headers: await headers() });
  });
}

const memberSchema = z.object({
  memberId: id,
  role: z.enum(["owner", "admin", "member"]),
  finance: z.string().optional(),
  fundraising: z.string().optional(),
  captable: z.string().optional(),
  salaries: z.string().optional(),
});

export async function updateMember(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return ownerAction(slug, memberSchema, form, async (ws, data) => {
    const member = await db.member.findFirst({ where: { id: data.memberId, organizationId: ws.workspaceId } });
    if (!member) throw new UserError("That person is no longer in the workspace.");
    if (member.role !== data.role) {
      // Better Auth refuses to remove the last owner.
      await auth.api.updateMemberRole({
        body: { memberId: member.id, role: data.role, organizationId: ws.workspaceId },
        headers: await headers(),
      });
    }
    const areas = data.role === "member" ? GRANTABLE.filter((area) => data[area] === "on") : [];
    await db.$transaction([
      db.moduleGrant.deleteMany({ where: { memberId: member.id } }),
      db.moduleGrant.createMany({ data: areas.map((area) => ({ memberId: member.id, area })) }),
    ]);
  });
}

export async function removeMember(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return ownerAction(slug, z.object({ memberId: id }), form, async (ws, data) => {
    if (data.memberId === ws.memberId) throw new UserError("You can't remove yourself.");
    const found = await db.member.count({ where: { id: data.memberId, organizationId: ws.workspaceId } });
    if (!found) throw new UserError("That person is no longer in the workspace.");
    await auth.api.removeMember({
      body: { memberIdOrEmail: data.memberId, organizationId: ws.workspaceId },
      headers: await headers(),
    });
    await db.goal.updateMany({ where: { workspaceId: ws.workspaceId, ownerId: data.memberId }, data: { ownerId: null } });
  });
}
