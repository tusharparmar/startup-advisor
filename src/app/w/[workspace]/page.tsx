import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Progress, Stat } from "@/components/ui";
import { formatDate, today } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireWorkspace } from "@/lib/workspace";
import { formatRunway } from "@/modules/finance/logic";
import { getFinanceSummary } from "@/modules/finance/queries";
import { StatusBadge } from "@/modules/goals/components";
import { needsAttention } from "@/modules/goals/logic";
import { listGoals } from "@/modules/goals/queries";
import { getNextItems } from "@/modules/guidance/queries";
import { dueState } from "@/modules/legal/logic";
import { getLegal } from "@/modules/legal/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace);
  const [finance, goals, guidance, legal] = await Promise.all([
    ws.can("finance") ? getFinanceSummary(workspace) : null,
    listGoals(workspace),
    getNextItems(workspace),
    getLegal(workspace),
  ]);
  const base = `/w/${workspace}`;
  const attention = goals.filter((g) => needsAttention(g, today()));
  const deadlines = legal.deadlines.filter((d) => dueState(d.dueDate, today()) !== "later").slice(0, 5);
  const open = goals.filter((g) => g.status !== "achieved" && g.status !== "dropped");

  return (
    <>
      <PageHeader title="Dashboard" description={`Stage: ${guidance.list.title}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        {finance && (
          <>
            <Stat label="Runway" value={formatRunway(finance.runway)} note={finance.runway.kind === "months" && finance.runway.estimate ? "Estimate" : finance.runway.kind === "unknown" ? "Add your balance and expenses in Finance" : undefined} />
            <Stat label="Cash balance" value={finance.balance === null ? "—" : formatMoney(finance.balance, ws.currency)} />
          </>
        )}
        <Stat label="Open goals" value={String(open.length)} note={`${attention.length} need attention`} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Goals needing attention" action={<Link href={`${base}/goals`} className="text-sm text-primary underline">All goals</Link>}>
          {attention.length === 0 ? (
            <Empty>{goals.length === 0 ? "Set your first goal to start tracking." : "Nothing at risk or overdue."}</Empty>
          ) : (
            <ul className="space-y-2">
              {attention.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <Link href={`${base}/goals/${g.id}`} className="underline">{g.title}</Link>
                  <StatusBadge status={g.status} />
                  {g.dueDate && <span className="text-muted">due {formatDate(g.dueDate)}</span>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Next things to take care of" action={<Link href={`${base}/guidance`} className="text-sm text-primary underline">Checklist</Link>}>
          <Progress value={Math.round((guidance.completed / guidance.list.items.length) * 100)} label="Current stage progress" />
          <p className="my-2 text-xs text-muted">{guidance.completed} of {guidance.list.items.length} done</p>
          {guidance.next.length === 0 ? (
            <Empty>This stage is complete. An owner or admin can move you to the next stage in Settings.</Empty>
          ) : (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {guidance.next.map((i) => <li key={i.id}>{i.title}</li>)}
            </ul>
          )}
        </Card>

        <Card title="Deadlines in the next 30 days" action={<Link href={`${base}/legal`} className="text-sm text-primary underline">Legal</Link>}>
          {deadlines.length === 0 ? (
            <Empty>Nothing due soon.</Empty>
          ) : (
            <ul className="space-y-2 text-sm">
              {deadlines.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2">
                  <span>{d.title}</span>
                  <span className="text-muted">{formatDate(d.dueDate)}</span>
                  {dueState(d.dueDate, today()) === "overdue" && <Badge tone="danger">Overdue</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
