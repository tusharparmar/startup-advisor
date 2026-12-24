import { CHECKLISTS } from "@/content/checklists";
import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/workspace";

export async function getChecklistState(slug: string) {
  const ws = await requireWorkspace(slug, "guidance");
  const [progress, goals] = await Promise.all([
    db.checklistProgress.findMany({ where: { workspaceId: ws.workspaceId } }),
    db.goal.findMany({ where: { workspaceId: ws.workspaceId, checklistItemId: { not: null } }, select: { id: true, checklistItemId: true } }),
  ]);
  return {
    done: new Map(progress.map((p) => [p.itemId, p])),
    goals: new Map(goals.map((g) => [g.checklistItemId as string, g.id])),
  };
}

export async function getNextItems(slug: string, count = 4) {
  const ws = await requireWorkspace(slug, "guidance");
  const { done } = await getChecklistState(slug);
  const list = CHECKLISTS.find((c) => c.stage === ws.stage)!;
  return {
    list,
    completed: list.items.filter((i) => done.has(i.id)).length,
    next: list.items.filter((i) => !done.has(i.id)).slice(0, count),
  };
}
