import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/session";
import { session } from "./session-state";

export async function makeUser(name = "User"): Promise<SessionUser> {
  const id = crypto.randomUUID();
  return db.user.create({
    data: { id, name, email: `${id}@example.test`, emailVerified: true },
    select: { id: true, name: true, email: true },
  });
}

export async function addMember(workspaceId: string, role: "owner" | "admin" | "member", grants: string[] = []) {
  const user = await makeUser(role);
  const member = await db.member.create({
    data: {
      id: crypto.randomUUID(),
      organizationId: workspaceId,
      userId: user.id,
      role,
      createdAt: new Date(),
      grants: { create: grants.map((area) => ({ area })) },
    },
  });
  return { user, member };
}

export async function makeWorkspace() {
  const id = crypto.randomUUID();
  const slug = `ws-${id.slice(0, 8)}`;
  await db.organization.create({
    data: { id, name: slug, slug, createdAt: new Date(), profile: { create: {} } },
  });
  const { user, member } = await addMember(id, "owner");
  return { id, slug, owner: user, ownerMember: member };
}

export function signInAs(user: SessionUser | null): void {
  session.user = user;
}

export function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}
