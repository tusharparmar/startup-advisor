import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Card, Disclosure, Empty, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { requireWorkspace } from "@/lib/workspace";
import { addKeyResult, deleteGoal, deleteKeyResult, recordProgress, updateGoal } from "@/modules/goals/actions";
import { GoalFields, ProgressLine, StatusBadge } from "@/modules/goals/components";
import { METRICS, STATUS_LABELS } from "@/modules/goals/logic";
import { getGoal } from "@/modules/goals/queries";
import { listMemberNames } from "@/modules/workspace/queries";

export const metadata: Metadata = { title: "Goal" };

export default async function Page({ params }: { params: Promise<{ workspace: string; goalId: string }> }) {
  const { workspace, goalId } = await params;
  const ws = await requireWorkspace(workspace, "goals");
  const [found, members] = await Promise.all([getGoal(workspace, goalId), listMemberNames(workspace)]);
  if (!found) notFound();
  const { goal, history } = found;

  return (
    <>
      <Link href={`/w/${workspace}/goals`} className="text-sm text-primary underline">All goals</Link>
      <PageHeader title={goal.title} description={goal.description ?? undefined}>
        <StatusBadge status={goal.status} />
      </PageHeader>
      <ProgressLine value={goal.progress} label="Goal progress" />

      <Card title="Key results">
        {goal.keyResults.length === 0 && <Empty>Add a measurable result, such as “Paying customers: 0 to 10”.</Empty>}
        <ul className="divide-y divide-border">
          {goal.keyResults.map((kr) => (
            <li key={kr.id} className="space-y-2 py-3">
              <p className="font-medium">{kr.title}</p>
              <p className="text-sm text-muted">
                Now <strong className="text-foreground">{kr.currentText}</strong> · from {kr.startText} to {kr.targetText} {kr.unit}
                {kr.metric && " · updates from Finance"}
              </p>
              <ProgressLine value={kr.progress} label={`Progress of ${kr.title}`} />
              <div className="flex flex-wrap items-end gap-3">
                {!kr.metric && (
                  <ActionForm key={kr.currentValue} action={recordProgress.bind(null, workspace)} submit="Update" submitLabel={`Update ${kr.title}`} variant="outline" className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="keyResultId" value={kr.id} />
                    <Field label="New value"><Input name="value" inputMode="decimal" required defaultValue={kr.currentValue} className="!w-28" /></Field>
                    <Field label="Note"><Input name="note" maxLength={500} /></Field>
                  </ActionForm>
                )}
                <ActionForm action={deleteKeyResult.bind(null, workspace)} submit="Delete" submitLabel={`Delete ${kr.title}`} variant="danger" confirm="Delete this key result and its history?">
                  <input type="hidden" name="keyResultId" value={kr.id} />
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Disclosure label="Add a key result">
        <ActionForm action={addKeyResult.bind(null, workspace)} submit="Add key result" reset className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="goalId" value={goal.id} />
          <Field label="Key result" className="sm:col-span-2"><Input name="title" required maxLength={200} /></Field>
          <Field label="Start"><Input name="startValue" inputMode="decimal" required defaultValue="0" /></Field>
          <Field label="Target"><Input name="targetValue" inputMode="decimal" required /></Field>
          <Field label="Unit"><Input name="unit" maxLength={20} placeholder="customers, %, months" /></Field>
          {ws.can("finance") && (
            <Field label="Value comes from">
              <Select name="metric" options={[["", "I'll update it"], ...Object.entries(METRICS)]} />
            </Field>
          )}
        </ActionForm>
      </Disclosure>

      <Disclosure label="Edit goal">
        <ActionForm key={JSON.stringify([goal.title, goal.status, goal.ownerId, goal.dueDate, goal.module, goal.description])} action={updateGoal.bind(null, workspace)} submit="Save goal" className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="goalId" value={goal.id} />
          <GoalFields members={members} values={goal} />
          <Field label="Status"><Select name="status" defaultValue={goal.status} options={Object.entries(STATUS_LABELS)} /></Field>
        </ActionForm>
      </Disclosure>
      <ActionForm action={deleteGoal.bind(null, workspace)} submit="Delete goal" variant="danger" confirm="Delete this goal and its history?">
        <input type="hidden" name="goalId" value={goal.id} />
      </ActionForm>

      {history.length > 0 && (
        <Card title="Progress history">
          <Table head={["Date", "Key result", "Value", "By", "Note"]}>
            {history.map((h) => (
              <tr key={h.id}>
                <td>{formatDate(h.createdAt)}</td>
                <td>{h.keyResult.title}</td>
                <td>{h.value.toString()}</td>
                <td>{h.authorName}</td>
                <td>{h.note}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  );
}
