import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/workspace";

/** Names only: safe for any member, e.g. to pick a goal owner. */
export async function listMemberNames(slug: string) {
  const ws = await requireWorkspace(slug);
  const members = await db.member.findMany({
    where: { organizationId: ws.workspaceId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true } } },
  });
  return members.map((m) => ({ id: m.id, name: m.user.name }));
}

export async function listMembersForOwner(slug: string) {
  const ws = await requireWorkspace(slug);
  if (ws.role !== "owner") return null;
  const [members, invitations] = await Promise.all([
    db.member.findMany({
      where: { organizationId: ws.workspaceId },
      orderBy: { createdAt: "asc" },
      include: { user: { select: { name: true, email: true } }, grants: true },
    }),
    db.invitation.findMany({
      where: { organizationId: ws.workspaceId, status: "pending", expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { members, invitations };
}
