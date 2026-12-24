import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/workspace";

export async function getLegal(slug: string) {
  const ws = await requireWorkspace(slug, "legal");
  const where = { workspaceId: ws.workspaceId };
  const [deadlines, completed, documents] = await Promise.all([
    db.deadline.findMany({ where: { ...where, completedAt: null }, orderBy: { dueDate: "asc" } }),
    db.deadline.findMany({ where: { ...where, completedAt: { not: null } }, orderBy: { completedAt: "desc" }, take: 10 }),
    db.legalDocument.findMany({ where, orderBy: { createdAt: "desc" } }),
  ]);
  return { deadlines, completed, documents };
}
