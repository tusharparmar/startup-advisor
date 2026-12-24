import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Badge, buttonClass, Card, PageHeader, Progress } from "@/components/ui";
import { ADVICE_NOTICE, CHECKLISTS } from "@/content/checklists";
import { formatDate } from "@/lib/dates";
import { requireWorkspace } from "@/lib/workspace";
import { makeGoal, setItemDone } from "@/modules/guidance/actions";
import { getChecklistState } from "@/modules/guidance/queries";

export const metadata: Metadata = { title: "What to do" };

export default async function Page({ params, searchParams }: { params: Promise<{ workspace: string }>; searchParams: Promise<{ stage?: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace, "guidance");
  const selected = (await searchParams).stage ?? ws.stage;
  const list = CHECKLISTS.find((c) => c.stage === selected) ?? CHECKLISTS[0];
  const { done, goals } = await getChecklistState(workspace);
  const completed = list.items.filter((i) => done.has(i.id)).length;

  return (
    <>
      <PageHeader title="What to take care of" description={list.summary} />
      <nav aria-label="Stages" className="flex flex-wrap gap-2">
        {CHECKLISTS.map((c) => (
          <Link key={c.stage} href={`?stage=${c.stage}`} aria-current={c.stage === list.stage ? "page" : undefined} className={buttonClass(c.stage === list.stage ? "primary" : "outline")}>
            {c.title}{c.stage === ws.stage && " (current)"}
          </Link>
        ))}
      </nav>
      <div className="space-y-1">
        <Progress value={Math.round((completed / list.items.length) * 100)} label={`${list.title} checklist progress`} />
        <p className="text-sm text-muted">{completed} of {list.items.length} done</p>
      </div>
      <p className="rounded-md border border-warning p-3 text-sm text-warning">{ADVICE_NOTICE}</p>
      <Card>
        <ul className="divide-y divide-border">
          {list.items.map((item) => {
            const progress = done.get(item.id);
            const goalId = goals.get(item.id);
            return (
              <li key={item.id} className="space-y-1 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className={progress ? "font-medium text-muted line-through" : "font-medium"}>{item.title}</h2>
                  {item.module !== "general" && <Badge>{item.module}</Badge>}
                  {item.regulated && <Badge tone="warning">check with a professional</Badge>}
                </div>
                <p className="text-sm text-muted">{item.why}</p>
                {progress && <p className="text-xs text-success">Done by {progress.completedBy} on {formatDate(progress.completedAt)}</p>}
                <div className="flex flex-wrap items-center gap-3">
                  <ActionForm key={String(Boolean(progress))} action={setItemDone.bind(null, workspace)} submit={progress ? "Mark not done" : "Mark done"} submitLabel={`${progress ? "Mark not done" : "Mark done"}: ${item.title}`} variant="outline">
                    <input type="hidden" name="itemId" value={item.id} />
                    <input type="hidden" name="done" value={progress ? "false" : "true"} />
                  </ActionForm>
                  {goalId ? (
                    <Link href={`/w/${workspace}/goals/${goalId}`} className="text-sm text-primary underline">View goal</Link>
                  ) : (
                    !progress && (
                      <ActionForm action={makeGoal.bind(null, workspace)} submit="Make it a goal" submitLabel={`Make it a goal: ${item.title}`} variant="link">
                        <input type="hidden" name="itemId" value={item.id} />
                      </ActionForm>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
