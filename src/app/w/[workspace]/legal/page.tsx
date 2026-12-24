import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, Disclosure, Empty, Field, Input, PageHeader, Select } from "@/components/ui";
import { ADVICE_NOTICE } from "@/content/checklists";
import { formatDate, today } from "@/lib/dates";
import { requireWorkspace } from "@/lib/workspace";
import { addDeadline, addDocument, completeDeadline, deleteDeadline, deleteDocument } from "@/modules/legal/actions";
import { CATEGORIES, DOC_TYPES, dueState, REPEATS, type Repeat } from "@/modules/legal/logic";
import { getLegal } from "@/modules/legal/queries";

export const metadata: Metadata = { title: "Legal" };

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace, "legal");
  const { deadlines, completed, documents } = await getLegal(workspace);
  const canEdit = ws.can("legal", "write");

  return (
    <>
      <PageHeader title="Legal & compliance" description="Deadlines you set, and where your documents are." />
      <p className="rounded-md border border-warning p-3 text-sm text-warning">{ADVICE_NOTICE}</p>

      {canEdit && (
        <Disclosure label="Add a deadline" open={deadlines.length === 0}>
          <ActionForm action={addDeadline.bind(null, workspace)} submit="Add deadline" reset className="grid gap-3 sm:grid-cols-2">
            <Field label="What is due" className="sm:col-span-2"><Input name="title" required maxLength={200} /></Field>
            <Field label="Category"><Select name="category" options={Object.entries(CATEGORIES)} /></Field>
            <Field label="Due date" hint="Confirm the date with your accountant"><Input name="dueDate" type="date" required /></Field>
            <Field label="Repeats"><Select name="repeat" options={Object.entries(REPEATS)} /></Field>
            <Field label="Notes"><Input name="notes" maxLength={1000} /></Field>
          </ActionForm>
        </Disclosure>
      )}

      <Card title="Upcoming deadlines">
        {deadlines.length === 0 && <Empty>No deadlines. Ask your accountant which filings apply to you and add them here.</Empty>}
        <ul className="divide-y divide-border">
          {deadlines.map((d) => {
            const state = dueState(d.dueDate, today());
            return (
              <li key={d.id} className="space-y-1 py-3">
                <p className="font-medium">{d.title} {state !== "later" && <Badge tone={state === "overdue" ? "danger" : "warning"}>{state === "overdue" ? "Overdue" : "Due soon"}</Badge>}</p>
                <p className="text-sm text-muted">{[formatDate(d.dueDate), CATEGORIES[d.category as keyof typeof CATEGORIES], REPEATS[d.repeat as Repeat], d.notes].filter(Boolean).join(" · ")}</p>
                {canEdit && (
                  <div className="flex gap-3">
                    <ActionForm action={completeDeadline.bind(null, workspace)} submit="Mark done" submitLabel={`Mark done: ${d.title}`} variant="outline">
                      <input type="hidden" name="deadlineId" value={d.id} />
                    </ActionForm>
                    <ActionForm action={deleteDeadline.bind(null, workspace)} submit="Delete" submitLabel={`Delete ${d.title}`} variant="danger" confirm="Delete this deadline?">
                      <input type="hidden" name="deadlineId" value={d.id} />
                    </ActionForm>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {completed.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-primary">Recently done</summary>
            <ul className="mt-2 space-y-1 text-sm text-muted">
              {completed.map((d) => <li key={d.id}>{d.title} · due {formatDate(d.dueDate)} · done {formatDate(d.completedAt!)}</li>)}
            </ul>
          </details>
        )}
      </Card>

      {canEdit && (
        <Disclosure label="Add a document">
          <ActionForm action={addDocument.bind(null, workspace)} submit="Add document" reset className="grid gap-3 sm:grid-cols-2">
            <Field label="Title" className="sm:col-span-2"><Input name="title" required maxLength={200} /></Field>
            <Field label="Type"><Select name="type" options={Object.entries(DOC_TYPES)} /></Field>
            <Field label="Other party"><Input name="counterparty" maxLength={100} /></Field>
            <Field label="Signed on"><Input name="signedDate" type="date" /></Field>
            <Field label="Expires on"><Input name="expiryDate" type="date" /></Field>
            <Field label="Link to the file" hint="Keep the file in your own drive"><Input name="link" type="url" /></Field>
            <Field label="Notes"><Input name="notes" maxLength={1000} /></Field>
          </ActionForm>
        </Disclosure>
      )}

      <Card title="Documents">
        {documents.length === 0 && <Empty>No documents listed.</Empty>}
        <ul className="divide-y divide-border">
          {documents.map((doc) => (
            <li key={doc.id} className="space-y-1 py-3">
              <p className="font-medium">
                {doc.link ? <a href={doc.link} target="_blank" rel="noreferrer noopener" className="text-primary underline">{doc.title}</a> : doc.title} <Badge>{DOC_TYPES[doc.type as keyof typeof DOC_TYPES] ?? doc.type}</Badge>
                {doc.expiryDate && dueState(doc.expiryDate, today()) !== "later" && <Badge tone="warning">{doc.expiryDate < today() ? "Expired" : "Expiring soon"}</Badge>}
              </p>
              <p className="text-sm text-muted">{[doc.counterparty, doc.signedDate && `signed ${formatDate(doc.signedDate)}`, doc.expiryDate && `expires ${formatDate(doc.expiryDate)}`, doc.notes].filter(Boolean).join(" · ")}</p>
              {canEdit && (
                <ActionForm action={deleteDocument.bind(null, workspace)} submit="Delete" submitLabel={`Delete ${doc.title}`} variant="danger" confirm="Delete this entry?">
                  <input type="hidden" name="documentId" value={doc.id} />
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
