import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, Disclosure, Empty, PageHeader } from "@/components/ui";
import { formatDate, today } from "@/lib/dates";
import { createGoal } from "@/modules/goals/actions";
import { GoalFields, ProgressLine, StatusBadge } from "@/modules/goals/components";
import { isOverdue } from "@/modules/goals/logic";
import { listGoals } from "@/modules/goals/queries";
import { listMemberNames } from "@/modules/workspace/queries";

export const metadata: Metadata = { title: "Goals" };

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const [goals, members] = await Promise.all([listGoals(workspace), listMemberNames(workspace)]);

  return (
    <>
      <PageHeader title="Goals" description="What you're aiming for, and how you'll measure it." />
      <Disclosure label="Add a goal" open={goals.length === 0}>
        <ActionForm action={createGoal.bind(null, workspace)} submit="Add goal" reset className="grid gap-3 sm:grid-cols-2">
          <GoalFields members={members} />
        </ActionForm>
      </Disclosure>
      {goals.length === 0 && <Empty>No goals yet. Start with the one thing that matters most this quarter.</Empty>}
      {goals.map((goal) => (
        <Card key={goal.id}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">
              <Link href={`/w/${workspace}/goals/${goal.id}`} className="hover:underline">{goal.title}</Link>
            </h2>
            <StatusBadge status={goal.status} />
            {isOverdue(goal, today()) && <Badge tone="danger">Overdue</Badge>}
          </div>
          <p className="mb-2 text-sm text-muted">
            {members.find((m) => m.id === goal.ownerId)?.name ?? "No owner"}
            {goal.dueDate && ` · due ${formatDate(goal.dueDate)}`}
            {` · ${goal.keyResults.length} key result${goal.keyResults.length === 1 ? "" : "s"}`}
          </p>
          <ProgressLine value={goal.progress} label={`Progress of ${goal.title}`} />
        </Card>
      ))}
    </>
  );
}
