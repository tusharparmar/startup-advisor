import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "./db";
import type { Area } from "./permissions";
import { getSessionUser } from "./session";
import { findWorkspace, ForbiddenError, type WorkspaceContext } from "./workspace";

export type FormState = { error?: string; ok?: boolean; at?: number };

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

/**
 * The body of every server action: authenticate, check permission, validate, run.
 * `area` is checked for write access.
 */
export async function runAction<S extends z.ZodType>(
  slug: string,
  area: Area,
  schema: S,
  form: FormData,
  handler: (ctx: WorkspaceContext, data: z.output<S>) => Promise<void>,
): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };
  const workspace = await findWorkspace(String(slug), user.id);
  if (!workspace || !workspace.can(area, "write")) return { error: new ForbiddenError().message };

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.path.length ? `${fieldLabel(String(issue.path[0]))}: ${issue.message}` : issue.message };
  }
  try {
    await handler({ user, ...workspace }, parsed.data);
  } catch (error) {
    if (error instanceof UserError || error instanceof ForbiddenError) return { error: error.message };
    if (isUniqueViolation(error)) return { error: "That entry already exists." };
    throw error;
  }
  revalidatePath(`/w/${workspace.slug}`, "layout");
  return { ok: true, at: Date.now() };
}

function fieldLabel(name: string): string {
  const words = name.replace(/Id$/, "").replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

/** Throws unless a scoped updateMany/deleteMany matched a row. */
export function mustAffect(result: { count: number }): void {
  if (result.count === 0) throw new UserError("That item no longer exists.");
}

/** Refuses ids that belong to another workspace. */
export async function assertMember(workspaceId: string, memberId: string): Promise<void> {
  const found = await db.member.count({ where: { id: memberId, organizationId: workspaceId } });
  if (!found) throw new UserError("Choose someone in this workspace.");
}
