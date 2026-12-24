import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Card, Empty, Field, Input, PageHeader, Select, Table } from "@/components/ui";
import { requireWorkspace } from "@/lib/workspace";
import { addHolding, deleteHolding } from "@/modules/fundraising/actions";
import { HOLDER_TYPES } from "@/modules/fundraising/logic";
import { getCapTable } from "@/modules/fundraising/queries";

export const metadata: Metadata = { title: "Cap table" };

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace, "captable");
  const { rows, total } = await getCapTable(workspace);
  const canEdit = ws.can("captable", "write");
  const count = (n: bigint) => n.toLocaleString("en-IN");

  return (
    <>
      <PageHeader title="Cap table" description="A simple record of who holds what. Your statutory registers remain the legal record." />
      <Card title={`Total: ${count(total)} shares`}>
        {rows.length === 0 ? (
          <Empty>No holdings yet. Start with the founders.</Empty>
        ) : (
          <Table head={["Holder", "Type", "Class", "Shares", "Ownership", ""]}>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>{e.holderName}</td>
                <td>{HOLDER_TYPES[e.holderType as keyof typeof HOLDER_TYPES] ?? e.holderType}</td>
                <td>{e.shareClass}</td>
                <td>{count(e.shares)}</td>
                <td>{e.percent.toFixed(2)}%</td>
                <td>
                  {canEdit && (
                    <ActionForm action={deleteHolding.bind(null, workspace)} submit="Delete" submitLabel={`Delete holding of ${e.holderName}`} variant="danger" confirm="Delete this holding?">
                      <input type="hidden" name="entryId" value={e.id} />
                    </ActionForm>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {canEdit && (
        <Card title="Add a holding">
          <ActionForm action={addHolding.bind(null, workspace)} submit="Add holding" reset className="grid gap-3 sm:grid-cols-2">
            <Field label="Holder"><Input name="holderName" required maxLength={100} /></Field>
            <Field label="Type"><Select name="holderType" options={Object.entries(HOLDER_TYPES)} /></Field>
            <Field label="Share class"><Input name="shareClass" required defaultValue="Equity" maxLength={40} /></Field>
            <Field label="Number of shares"><Input name="shares" inputMode="numeric" required /></Field>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
