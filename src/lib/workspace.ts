import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { can, toRole, type Area, type Level, type Role } from "./permissions";
import { getSessionUser, type SessionUser } from "./session";
import type { Stage } from "@/generated/prisma/enums";

export type WorkspaceContext = {
  user: SessionUser;
  workspaceId: string;
  slug: string;
  name: string;
  stage: Stage;
  currency: string;
  memberId: string;
  role: Role;
  can: (area: Area, level?: Level) => boolean;
};

export class ForbiddenError extends Error {
  constructor() {
    super("You don't have permission to do that.");
  }
}

/** The caller's membership of a workspace, or null if they have none. */
export async function findWorkspace(slug: string, userId: string): Promise<Omit<WorkspaceContext, "user"> | null> {
  const member = await db.member.findFirst({
    where: { userId, organization: { slug } },
    include: { grants: true, organization: { include: { profile: true } } },
  });
  if (!member) return null;
  const role = toRole(member.role);
  const grants = member.grants.map((g) => g.area);
  return {
    workspaceId: member.organizationId,
    slug,
    name: member.organization.name,
    stage: member.organization.profile?.stage ?? "idea",
    currency: member.organization.profile?.currency ?? "INR",
    memberId: member.id,
    role,
    can: (area, level = "read") => can(role, grants, area, level),
  };
}

/** Guard for every page and query. Without `area`, any member passes. */
export async function requireWorkspace(slug: string, area?: Area, level: Level = "read"): Promise<WorkspaceContext> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  const workspace = await findWorkspace(slug, user.id);
  if (!workspace) notFound();
  if (area && !workspace.can(area, level)) notFound();
  return { user, ...workspace };
}
