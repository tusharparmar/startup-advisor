import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, Disclosure, Empty, Field, Input, PageHeader, Select } from "@/components/ui";
import { formatDate, toDateInput } from "@/lib/dates";
import { formatMoney, toMajorString } from "@/lib/money";
import { requireWorkspace } from "@/lib/workspace";
import { addCandidate, addPerson, addRole, deleteCandidate, deletePerson, deleteRole, setCandidateStage, setRoleStatus, setTaskDone, updatePerson } from "@/modules/team/actions";
import { CANDIDATE_STAGES, PERSON_TYPES, ROLE_STATUS } from "@/modules/team/logic";
import { getTeam } from "@/modules/team/queries";

export const metadata: Metadata = { title: "Team" };

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace, "team");
  const { people, roles } = await getTeam(workspace);
  const canEdit = ws.can("team", "write");
  const salaries = ws.can("salaries");

  return (
    <>
      <PageHeader title="Team & hiring" />

      {canEdit && (
        <Disclosure label="Add a person" open={people.length === 0}>
          <ActionForm action={addPerson.bind(null, workspace)} submit="Add person" reset className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={100} /></Field>
            <Field label="Job title"><Input name="title" required maxLength={100} /></Field>
            <Field label="Type"><Select name="type" defaultValue="employee" options={Object.entries(PERSON_TYPES)} /></Field>
            <Field label="Email"><Input name="email" type="email" /></Field>
            <Field label="Start date"><Input name="startDate" type="date" /></Field>
            <Field label={`Monthly pay (${ws.currency})`}><Input name="salary" inputMode="decimal" /></Field>
          </ActionForm>
        </Disclosure>
      )}

      <Card title="People">
        {people.length === 0 && <Empty>No one listed yet. Start with the founders.</Empty>}
        <ul className="divide-y divide-border">
          {people.map((p) => {
            const left = p.onboarding.filter((t) => !t.done).length;
            return (
              <li key={p.id} className="space-y-2 py-3">
                <p className="font-medium">{p.name} <span className="font-normal text-muted">· {p.title}</span> <Badge>{PERSON_TYPES[p.type as keyof typeof PERSON_TYPES] ?? p.type}</Badge></p>
                <p className="text-sm text-muted">
                  {[p.email, p.startDate && `from ${formatDate(p.startDate)}`, p.endDate && `until ${formatDate(p.endDate)}`, salaries && p.monthlySalaryMinor !== null && `${formatMoney(p.monthlySalaryMinor, p.currency)} a month`].filter(Boolean).join(" · ")}
                </p>
                {p.onboarding.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-sm text-primary">Onboarding: {left === 0 ? "complete" : `${left} left`}</summary>
                    <ul className="mt-2 space-y-1">
                      {p.onboarding.map((t) => (
                        <li key={t.id} className="flex items-center gap-3 text-sm">
                          <span className={t.done ? "text-muted line-through" : ""}>{t.title}</span>
                          <ActionForm key={String(t.done)} action={setTaskDone.bind(null, workspace)} submit={t.done ? "Undo" : "Done"} submitLabel={`${t.done ? "Undo" : "Done"}: ${t.title} for ${p.name}`} variant="link">
                            <input type="hidden" name="taskId" value={t.id} />
                            <input type="hidden" name="done" value={t.done ? "false" : "true"} />
                          </ActionForm>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {canEdit && (
                  <details>
                    <summary className="cursor-pointer text-sm text-primary">Edit {p.name}</summary>
                    <ActionForm key={JSON.stringify([p.title, p.endDate, String(p.monthlySalaryMinor)])} action={updatePerson.bind(null, workspace)} submit="Save" submitLabel={`Save ${p.name}`} variant="outline" className="mt-2 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="personId" value={p.id} />
                      <Field label="Job title"><Input name="title" required defaultValue={p.title} /></Field>
                      <Field label="Last day"><Input name="endDate" type="date" defaultValue={p.endDate ? toDateInput(p.endDate) : ""} /></Field>
                      {salaries && <Field label="Monthly pay"><Input name="salary" inputMode="decimal" defaultValue={p.monthlySalaryMinor === null ? "" : toMajorString(p.monthlySalaryMinor)} /></Field>}
                    </ActionForm>
                    <ActionForm action={deletePerson.bind(null, workspace)} submit="Delete record" submitLabel={`Delete ${p.name}`} variant="danger" confirm={`Delete ${p.name}'s record?`}>
                      <input type="hidden" name="personId" value={p.id} />
                    </ActionForm>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Hiring">
        {roles.length === 0 && <Empty>No open roles.</Empty>}
        <ul className="divide-y divide-border">
          {roles.map((role) => (
            <li key={role.id} className="space-y-2 py-3">
              <p className="font-medium">{role.title} <Badge>{ROLE_STATUS[role.status as keyof typeof ROLE_STATUS] ?? role.status}</Badge></p>
              {canEdit && (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <ActionForm key={role.status} action={setRoleStatus.bind(null, workspace)} submit="Save" submitLabel={`Save status of ${role.title}`} variant="outline" className="flex items-center gap-2">
                      <input type="hidden" name="roleId" value={role.id} />
                      <Select name="status" aria-label={`Status of ${role.title}`} defaultValue={role.status} options={Object.entries(ROLE_STATUS)} />
                    </ActionForm>
                    <ActionForm action={deleteRole.bind(null, workspace)} submit="Delete" submitLabel={`Delete role ${role.title}`} variant="danger" confirm="Delete this role and its candidates?">
                      <input type="hidden" name="roleId" value={role.id} />
                    </ActionForm>
                  </div>
                  <ul className="space-y-1 pl-3">
                    {role.candidates.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <span>{[c.name, c.email, c.notes].filter(Boolean).join(" · ")}</span>
                        <ActionForm key={c.stage} action={setCandidateStage.bind(null, workspace)} submit="Move" submitLabel={`Move ${c.name}`} variant="link" className="flex items-center gap-1">
                          <input type="hidden" name="candidateId" value={c.id} />
                          <Select name="stage" aria-label={`Stage of ${c.name}`} defaultValue={c.stage} options={Object.entries(CANDIDATE_STAGES)} />
                        </ActionForm>
                        <ActionForm action={deleteCandidate.bind(null, workspace)} submit="Remove" submitLabel={`Remove ${c.name}`} variant="danger" confirm={`Remove ${c.name}?`}>
                          <input type="hidden" name="candidateId" value={c.id} />
                        </ActionForm>
                      </li>
                    ))}
                  </ul>
                  <details>
                    <summary className="cursor-pointer text-sm text-primary">Add candidate for {role.title}</summary>
                    <ActionForm action={addCandidate.bind(null, workspace)} submit="Add candidate" reset variant="outline" className="mt-2 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="roleId" value={role.id} />
                      <Field label="Name"><Input name="name" required /></Field>
                      <Field label="Email"><Input name="email" type="email" /></Field>
                      <Field label="Notes"><Input name="notes" maxLength={1000} /></Field>
                    </ActionForm>
                  </details>
                </>
              )}
            </li>
          ))}
        </ul>
        {canEdit && (
          <ActionForm action={addRole.bind(null, workspace)} submit="Add role" reset variant="outline" className="mt-3 flex flex-wrap items-end gap-3">
            <Field label="Role to hire"><Input name="title" required maxLength={100} /></Field>
          </ActionForm>
        )}
      </Card>
    </>
  );
}
