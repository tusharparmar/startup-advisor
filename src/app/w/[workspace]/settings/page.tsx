import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Card, Empty, Field, Input, PageHeader, Select } from "@/components/ui";
import { CURRENCIES } from "@/lib/money";
import { GRANTABLE } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/workspace";
import { cancelInvitation, inviteMember, removeMember, setCurrency, setStage, updateMember } from "@/modules/workspace/actions";
import { listMembersForOwner } from "@/modules/workspace/queries";

export const metadata: Metadata = { title: "Settings" };

const ROLE_OPTIONS = [["member", "Member"], ["admin", "Admin"], ["owner", "Owner"]] as const;
const GRANT_LABELS = { finance: "Finance", fundraising: "Fundraising", captable: "Cap table", salaries: "Salaries" };
const STAGE_OPTIONS = [["idea", "Idea"], ["mvp", "MVP"], ["launch", "Launch"], ["growth", "Growth"]] as const;

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace);
  const team = await listMembersForOwner(workspace);

  return (
    <>
      <PageHeader title="Settings" />
      {ws.role !== "member" && (
        <Card title="Stage">
          <ActionForm action={setStage.bind(null, ws.slug)} submit="Save stage" className="flex flex-wrap items-end gap-3">
            <Field label="Where is your startup?"><Select key={ws.stage} name="stage" defaultValue={ws.stage} options={STAGE_OPTIONS} /></Field>
          </ActionForm>
        </Card>
      )}
      {ws.role === "owner" && (
        <Card title="Currency">
          <ActionForm action={setCurrency.bind(null, ws.slug)} submit="Save currency" className="flex flex-wrap items-end gap-3">
            <Field label="Currency" hint="Locked once amounts are recorded">
              <Select key={ws.currency} name="currency" defaultValue={ws.currency} options={CURRENCIES.map((c) => [c, c] as const)} />
            </Field>
          </ActionForm>
        </Card>
      )}
      {!team ? (
        <Empty>Only owners can manage members.</Empty>
      ) : (
        <>
          <Card title="Invite someone">
            <ActionForm action={inviteMember.bind(null, ws.slug)} submit="Send invitation" reset className="flex flex-wrap items-end gap-3">
              <Field label="Email"><Input name="email" type="email" required /></Field>
              <Field label="Role"><Select name="role" options={ROLE_OPTIONS.slice(0, 2)} /></Field>
            </ActionForm>
            {team.invitations.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm">
                {team.invitations.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-2">
                    <span>{i.email} · {i.role} · pending</span>
                    <ActionForm action={cancelInvitation.bind(null, ws.slug)} submit="Cancel" submitLabel={`Cancel invitation for ${i.email}`} variant="danger">
                      <input type="hidden" name="invitationId" value={i.id} />
                    </ActionForm>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Members">
            <p className="mb-3 text-sm text-muted">Owners and admins see everything. Members see sensitive areas only if ticked.</p>
            <ul className="divide-y divide-border">
              {team.members.map((m) => (
                <li key={m.id} className="space-y-2 py-3">
                  <p className="font-medium">{m.user.name} <span className="text-sm font-normal text-muted">{m.user.email}</span></p>
                  <ActionForm key={`${m.role}-${m.grants.map((g) => g.area).join()}`} action={updateMember.bind(null, ws.slug)} submit="Save" submitLabel={`Save ${m.user.name}`} variant="outline" className="flex flex-wrap items-center gap-3 text-sm">
                    <input type="hidden" name="memberId" value={m.id} />
                    <Select name="role" aria-label={`Role of ${m.user.name}`} defaultValue={m.role} options={ROLE_OPTIONS} className="!w-auto" />
                    {GRANTABLE.map((area) => (
                      <label key={area} className="flex items-center gap-1">
                        <input type="checkbox" name={area} defaultChecked={m.grants.some((g) => g.area === area)} />
                        {GRANT_LABELS[area]}
                      </label>
                    ))}
                  </ActionForm>
                  {m.id !== ws.memberId && (
                    <ActionForm action={removeMember.bind(null, ws.slug)} submit="Remove" submitLabel={`Remove ${m.user.name}`} variant="danger" confirm={`Remove ${m.user.name} from ${ws.name}?`}>
                      <input type="hidden" name="memberId" value={m.id} />
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </>
  );
}
