import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/workspace";

export async function getTeam(slug: string) {
  const ws = await requireWorkspace(slug, "team");
  const where = { workspaceId: ws.workspaceId };
  const canManage = ws.can("team", "write");
  const salaries = ws.can("salaries");

  const [people, roles] = await Promise.all([
    db.person.findMany({
      where,
      // Salaries never leave the database for people who may not see them.
      omit: { monthlySalaryMinor: !salaries },
      include: { onboarding: { orderBy: { position: "asc" } } },
      orderBy: [{ endDate: { sort: "desc", nulls: "first" } }, { name: "asc" }],
    }),
    db.openRole.findMany({ where, include: { candidates: { orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "desc" } }),
  ]);

  return {
    people: people.map((p) => ({
      ...p,
      monthlySalaryMinor: "monthlySalaryMinor" in p ? (p.monthlySalaryMinor as bigint | null) : null,
      email: canManage ? p.email : null,
      onboarding: canManage ? p.onboarding : [],
    })),
    // Candidates' details are only for those running hiring.
    roles: roles.map((r) => ({ ...r, candidates: canManage ? r.candidates : [] })),
  };
}
