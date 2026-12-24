"use server";

import { z } from "zod";
import { mustAffect, runAction, UserError, type FormState } from "@/lib/action";
import { db } from "@/lib/db";
import { id } from "@/lib/fields";
import { ForbiddenError, type WorkspaceContext } from "@/lib/workspace";
import { ONBOARDING_TASKS } from "./logic";
import { candidateSchema, candidateStageSchema, personSchema, personUpdateSchema, roleSchema, roleStatusSchema } from "./schema";

function salaryData(ws: WorkspaceContext, salary: bigint | null | undefined) {
  if (salary === undefined) return {};
  if (!ws.can("salaries", "write")) throw new ForbiddenError();
  return { monthlySalaryMinor: salary };
}

export async function addPerson(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", personSchema, form, async (ws, { salary, ...data }) => {
    await db.person.create({
      data: {
        ...data,
        ...salaryData(ws, salary),
        currency: ws.currency,
        workspaceId: ws.workspaceId,
        onboarding: {
          create: data.type === "founder" ? [] : ONBOARDING_TASKS.map((title, position) => ({ title, position, workspaceId: ws.workspaceId })),
        },
      },
    });
  });
}

export async function updatePerson(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", personUpdateSchema, form, async (ws, { personId, salary, ...data }) => {
    mustAffect(await db.person.updateMany({ where: { id: personId, workspaceId: ws.workspaceId }, data: { ...data, ...salaryData(ws, salary) } }));
  });
}

export async function deletePerson(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", z.object({ personId: id }), form, async (ws, data) => {
    mustAffect(await db.person.deleteMany({ where: { id: data.personId, workspaceId: ws.workspaceId } }));
  });
}

export async function setTaskDone(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", z.object({ taskId: id, done: z.enum(["true", "false"]) }), form, async (ws, data) => {
    mustAffect(await db.onboardingTask.updateMany({ where: { id: data.taskId, workspaceId: ws.workspaceId }, data: { done: data.done === "true" } }));
  });
}

export async function addRole(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", roleSchema, form, async (ws, data) => {
    await db.openRole.create({ data: { ...data, workspaceId: ws.workspaceId } });
  });
}

export async function setRoleStatus(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", roleStatusSchema, form, async (ws, data) => {
    mustAffect(await db.openRole.updateMany({ where: { id: data.roleId, workspaceId: ws.workspaceId }, data: { status: data.status } }));
  });
}

export async function deleteRole(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", z.object({ roleId: id }), form, async (ws, data) => {
    mustAffect(await db.openRole.deleteMany({ where: { id: data.roleId, workspaceId: ws.workspaceId } }));
  });
}

export async function addCandidate(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", candidateSchema, form, async (ws, data) => {
    const role = await db.openRole.count({ where: { id: data.roleId, workspaceId: ws.workspaceId } });
    if (!role) throw new UserError("That role no longer exists.");
    await db.candidate.create({ data: { ...data, workspaceId: ws.workspaceId } });
  });
}

export async function setCandidateStage(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", candidateStageSchema, form, async (ws, data) => {
    mustAffect(await db.candidate.updateMany({ where: { id: data.candidateId, workspaceId: ws.workspaceId }, data: { stage: data.stage } }));
  });
}

export async function deleteCandidate(slug: string, _: FormState, form: FormData): Promise<FormState> {
  return runAction(slug, "team", z.object({ candidateId: id }), form, async (ws, data) => {
    mustAffect(await db.candidate.deleteMany({ where: { id: data.candidateId, workspaceId: ws.workspaceId } }));
  });
}
