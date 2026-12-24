import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, Disclosure, Empty, Field, Input, PageHeader, Progress, Select } from "@/components/ui";
import { DATA_ROOM } from "@/content/data-room";
import { formatDate, toDateInput } from "@/lib/dates";
import { formatMoney, toMajorString } from "@/lib/money";
import { requireWorkspace } from "@/lib/workspace";
import { addInvestor, addRound, deleteInvestor, deleteRound, setDataRoomItem, setRoundStatus, updateInvestor } from "@/modules/fundraising/actions";
import { INVESTOR_STAGES } from "@/modules/fundraising/logic";
import { getPipeline } from "@/modules/fundraising/queries";

export const metadata: Metadata = { title: "Fundraising" };

const STATUS = [["planned", "Planned"], ["open", "Open"], ["closed", "Closed"]] as const;

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace, "fundraising");
  const { rounds, investors, dataRoom } = await getPipeline(workspace);
  const canEdit = ws.can("fundraising", "write");

  return (
    <>
      <PageHeader title="Fundraising" description="Rounds, investors and your data room." />

      <Card title="Rounds">
        {rounds.length === 0 && <Empty>No rounds yet. Add one when you start planning to raise.</Empty>}
        <ul className="divide-y divide-border">
          {rounds.map((r) => (
            <li key={r.id} className="space-y-2 py-3">
              <p className="font-medium">{r.name} <Badge>{r.status}</Badge></p>
              <Progress value={Math.min(100, Number((r.committedMinor * BigInt(100)) / r.targetMinor))} label={`${r.name} committed`} />
              <p className="text-sm text-muted">{formatMoney(r.committedMinor, r.currency)} committed of {formatMoney(r.targetMinor, r.currency)}</p>
              {canEdit && (
                <div className="flex flex-wrap items-center gap-3">
                  <ActionForm key={r.status} action={setRoundStatus.bind(null, workspace)} submit="Save" submitLabel={`Save status of ${r.name}`} variant="outline" className="flex items-center gap-2">
                    <input type="hidden" name="roundId" value={r.id} />
                    <Select name="status" aria-label={`Status of ${r.name}`} defaultValue={r.status} options={STATUS} />
                  </ActionForm>
                  <ActionForm action={deleteRound.bind(null, workspace)} submit="Delete" submitLabel={`Delete ${r.name}`} variant="danger" confirm="Delete this round? Its investors are kept.">
                    <input type="hidden" name="roundId" value={r.id} />
                  </ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>
        {canEdit && (
          <ActionForm action={addRound.bind(null, workspace)} submit="Add round" reset variant="outline" className="mt-3 flex flex-wrap items-end gap-3">
            <Field label="Round name"><Input name="name" required maxLength={60} placeholder="Pre-seed" /></Field>
            <Field label={`Target (${ws.currency})`}><Input name="target" inputMode="decimal" required /></Field>
            <Field label="Status"><Select name="status" options={STATUS} /></Field>
          </ActionForm>
        )}
      </Card>

      {canEdit && (
        <Disclosure label="Add an investor">
          <ActionForm action={addInvestor.bind(null, workspace)} submit="Add investor" reset className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={100} /></Field>
            <Field label="Firm"><Input name="firm" maxLength={100} /></Field>
            <Field label="Email"><Input name="email" type="email" /></Field>
            <Field label="Round"><Select name="roundId" options={[["", "Not set"], ...rounds.map((r) => [r.id, r.name] as const)]} /></Field>
            <Field label="Stage"><Select name="stage" options={Object.entries(INVESTOR_STAGES)} /></Field>
            <Field label={`Amount (${ws.currency})`}><Input name="amount" inputMode="decimal" /></Field>
            <Field label="Next step"><Input name="nextStep" maxLength={300} /></Field>
            <Field label="By"><Input name="nextStepDate" type="date" /></Field>
          </ActionForm>
        </Disclosure>
      )}

      <Card title="Investor pipeline">
        {investors.length === 0 && <Empty>No investors yet. List the people you plan to talk to.</Empty>}
        <ul className="divide-y divide-border">
          {investors.map((i) => (
            <li key={i.id} className="space-y-2 py-3">
              <p className="font-medium">
                {i.name} {i.firm && <span className="font-normal text-muted">· {i.firm}</span>} <Badge>{INVESTOR_STAGES[i.stage]}</Badge>
              </p>
              <p className="text-sm text-muted">
                {[i.round?.name, i.email, i.amountMinor === null ? null : formatMoney(i.amountMinor, i.currency), i.nextStep, i.nextStepDate && `by ${formatDate(i.nextStepDate)}`].filter(Boolean).join(" · ")}
              </p>
              {canEdit && (
                <div className="flex flex-wrap items-end gap-3">
                  <ActionForm key={JSON.stringify([i.stage, String(i.amountMinor), i.nextStep, i.nextStepDate])} action={updateInvestor.bind(null, workspace)} submit="Update" submitLabel={`Update ${i.name}`} variant="outline" className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="investorId" value={i.id} />
                    <Field label="Stage"><Select name="stage" defaultValue={i.stage} options={Object.entries(INVESTOR_STAGES)} /></Field>
                    <Field label="Amount"><Input name="amount" inputMode="decimal" defaultValue={i.amountMinor === null ? "" : toMajorString(i.amountMinor)} /></Field>
                    <Field label="Next step"><Input name="nextStep" defaultValue={i.nextStep ?? ""} /></Field>
                    <Field label="By"><Input name="nextStepDate" type="date" defaultValue={i.nextStepDate ? toDateInput(i.nextStepDate) : ""} /></Field>
                  </ActionForm>
                  <ActionForm action={deleteInvestor.bind(null, workspace)} submit="Delete" submitLabel={`Delete ${i.name}`} variant="danger" confirm={`Delete ${i.name}?`}>
                    <input type="hidden" name="investorId" value={i.id} />
                  </ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title={`Data room checklist (${dataRoom.size}/${DATA_ROOM.length})`}>
        <ul className="divide-y divide-border">
          {DATA_ROOM.map((item) => {
            const done = dataRoom.has(item.id);
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className={done ? "text-muted line-through" : ""}>{item.title}</span>
                {canEdit ? (
                  <ActionForm key={String(done)} action={setDataRoomItem.bind(null, workspace)} submit={done ? "Undo" : "Ready"} submitLabel={`${done ? "Not ready" : "Ready"}: ${item.title}`} variant="link">
                    <input type="hidden" name="itemId" value={item.id} />
                    <input type="hidden" name="done" value={done ? "false" : "true"} />
                  </ActionForm>
                ) : (
                  <Badge tone={done ? "success" : "neutral"}>{done ? "Ready" : "Missing"}</Badge>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
