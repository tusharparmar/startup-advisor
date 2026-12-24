import { Badge, Field, Input, Progress, Select, Textarea, type Tone } from "@/components/ui";
import { toDateInput } from "@/lib/dates";
import { STATUS_LABELS, type GoalStatus } from "./logic";

const TONES: Record<GoalStatus, Tone> = { on_track: "success", at_risk: "warning", off_track: "danger", achieved: "success", dropped: "neutral" };

export function StatusBadge({ status }: { status: GoalStatus }) {
  return <Badge tone={TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function ProgressLine({ value, label }: { value: number | null; label: string }) {
  if (value === null) return <p className="text-xs text-muted">No progress data yet</p>;
  return (
    <div className="flex items-center gap-2">
      <Progress value={value} label={label} />
      <span className="w-10 text-right text-xs text-muted">{value}%</span>
    </div>
  );
}

type Values = { title?: string; description?: string | null; module?: string | null; ownerId?: string | null; dueDate?: Date | null };

export function GoalFields({ members, values = {} }: { members: { id: string; name: string }[]; values?: Values }) {
  return (
    <>
      <Field label="Goal" className="sm:col-span-2">
        <Input name="title" required maxLength={200} defaultValue={values.title} placeholder="Reach product-market fit" />
      </Field>
      <Field label="Why it matters" className="sm:col-span-2">
        <Textarea name="description" defaultValue={values.description ?? ""} />
      </Field>
      <Field label="Owner">
        <Select name="ownerId" defaultValue={values.ownerId ?? ""} options={[["", "No owner"], ...members.map((m) => [m.id, m.name] as const)]} />
      </Field>
      <Field label="Due date">
        <Input name="dueDate" type="date" defaultValue={values.dueDate ? toDateInput(values.dueDate) : ""} />
      </Field>
      <Field label="Area">
        <Select name="module" defaultValue={values.module ?? ""} options={[["", "General"], ["finance", "Finance"], ["fundraising", "Fundraising"], ["team", "Team"], ["legal", "Legal"]]} />
      </Field>
    </>
  );
}
