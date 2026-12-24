import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { requireWorkspace, type WorkspaceContext } from "@/lib/workspace";
import { getFinanceSummary } from "@/modules/finance/queries";
import { goalProgress, isMetric, keyResultProgress, metricProgress, readMetric } from "./logic";
import type { Prisma } from "@/generated/prisma/client";

const include = { keyResults: { orderBy: { id: "asc" } } } satisfies Prisma.GoalInclude;
type GoalRow = Prisma.GoalGetPayload<{ include: typeof include }>;

/** Adds progress. Finance metrics are only read for people allowed to see finance. */
async function present(ws: WorkspaceContext, goals: GoalRow[]) {
  const usesMetrics = goals.some((g) => g.keyResults.some((k) => k.metric));
  const summary = usesMetrics && ws.can("finance") ? await getFinanceSummary(ws.slug) : null;

  return goals.map((goal) => {
    const keyResults = goal.keyResults.map((kr) => {
      const start = Number(kr.startValue);
      const target = Number(kr.targetValue);
      let progress: number | null;
      let currentText: string;
      if (isMetric(kr.metric)) {
        const reading = summary && readMetric(kr.metric, summary, (m) => formatMoney(m, ws.currency));
        progress = reading ? metricProgress(start, target, reading) : null;
        currentText = reading ? reading.text : "Needs finance access";
      } else {
        progress = keyResultProgress(start, target, Number(kr.currentValue));
        currentText = kr.currentValue.toString();
      }
      const hidden = kr.metric !== null && !summary;
      return {
        id: kr.id,
        title: kr.title,
        unit: kr.unit,
        metric: kr.metric,
        progress,
        currentText,
        // Targets of finance metrics are finance figures too.
        startText: hidden ? "—" : kr.startValue.toString(),
        targetText: hidden ? "—" : kr.targetValue.toString(),
        currentValue: kr.currentValue.toString(),
      };
    });
    return { ...goal, keyResults, progress: goalProgress(keyResults.map((k) => k.progress)) };
  });
}

export async function listGoals(slug: string) {
  const ws = await requireWorkspace(slug, "goals");
  const goals = await db.goal.findMany({
    where: { workspaceId: ws.workspaceId },
    include,
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
  });
  return present(ws, goals);
}

export async function getGoal(slug: string, goalId: string) {
  const ws = await requireWorkspace(slug, "goals");
  const goal = await db.goal.findFirst({ where: { id: goalId, workspaceId: ws.workspaceId }, include });
  if (!goal) return null;
  const history = await db.keyResultUpdate.findMany({
    where: { workspaceId: ws.workspaceId, keyResult: { goalId } },
    include: { keyResult: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return { goal: (await present(ws, [goal]))[0], history };
}
