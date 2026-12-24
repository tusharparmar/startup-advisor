import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Card, Disclosure, Empty, Field, Input, PageHeader, Select, Stat, Table } from "@/components/ui";
import { formatDate, formatMonth, toDateInput, today } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireWorkspace } from "@/lib/workspace";
import { addTransaction, deleteBalance, deleteBudget, deleteTransaction, setBalance, setBudget } from "@/modules/finance/actions";
import { formatRunway } from "@/modules/finance/logic";
import { getFinanceOverview } from "@/modules/finance/queries";

export const metadata: Metadata = { title: "Finance" };

const KINDS = [["expense", "Expense"], ["income", "Income"], ["funding", "Money raised or borrowed"]] as const;
const SHOWN = 100;

export default async function Page({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const ws = await requireWorkspace(workspace, "finance");
  const data = await getFinanceOverview(workspace);
  const canEdit = ws.can("finance", "write");
  const money = (minor: bigint) => formatMoney(minor, ws.currency);
  const now = toDateInput(today());
  const burn = data.burn;

  return (
    <>
      <PageHeader title="Finance & runway" description={`All amounts in ${ws.currency}.`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Cash balance" value={data.balance === null ? "—" : money(data.balance)} note={data.balance === null ? "Record your bank balance to start" : undefined} />
        <Stat
          label="Monthly net burn"
          value={burn === null ? "—" : burn.netMinor > BigInt(0) ? money(burn.netMinor) : "Not burning cash"}
          note={burn === null ? "Add income and expenses" : `Average over ${burn.months} month${burn.months === 1 ? "" : "s"}${burn.estimate ? " (estimate)" : ""}`}
        />
        <Stat label="Runway" value={formatRunway(data.runway)} note={data.runway.kind === "months" && data.runway.estimate ? "Estimate: under 3 full months of data" : undefined} />
      </div>

      {canEdit && (
        <>
          <Disclosure label="Add income or expense" open={data.transactions.length === 0}>
            <ActionForm action={addTransaction.bind(null, workspace)} submit="Add entry" reset className="grid gap-3 sm:grid-cols-2">
              <Field label="Type"><Select name="kind" options={KINDS} /></Field>
              <Field label="Date"><Input name="date" type="date" required max={now} defaultValue={now} /></Field>
              <Field label="Amount"><Input name="amount" inputMode="decimal" required /></Field>
              <Field label="Category"><Input name="category" required maxLength={60} placeholder="Salaries, Cloud, Sales" /></Field>
              <Field label="Description" className="sm:col-span-2"><Input name="description" maxLength={300} /></Field>
            </ActionForm>
          </Disclosure>
          <Disclosure label="Record bank balance" open={data.snapshots.length === 0}>
            <ActionForm action={setBalance.bind(null, workspace)} submit="Save balance" reset className="grid gap-3 sm:grid-cols-2">
              <Field label="Closing balance"><Input name="amount" inputMode="decimal" required /></Field>
              <Field label="At the end of" hint="Entries after this date are added to it"><Input name="date" type="date" required max={now} defaultValue={now} /></Field>
            </ActionForm>
          </Disclosure>
        </>
      )}

      <Card title="Last 6 months">
        <Table head={["Month", "Income", "Expense", "Raised"]}>
          {data.totals.map((t) => (
            <tr key={t.month.toISOString()}>
              <td>{formatMonth(t.month)}</td>
              <td>{money(t.income)}</td>
              <td>{money(t.expense)}</td>
              <td>{money(t.funding)}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title={`Budget for ${formatMonth(data.month)}`}>
        {data.budget.length === 0 ? (
          <Empty>No budget or spending this month.</Empty>
        ) : (
          <Table head={["Category", "Budget", "Spent", "Left"]}>
            {data.budget.map((row) => (
              <tr key={row.category}>
                <td>{row.category}</td>
                <td>{money(row.budget)}</td>
                <td>{money(row.actual)}</td>
                <td className={row.actual > row.budget ? "text-danger" : ""}>{money(row.budget - row.actual)}</td>
              </tr>
            ))}
          </Table>
        )}
        {canEdit && (
          <ActionForm action={setBudget.bind(null, workspace)} submit="Set budget" reset variant="outline" className="mt-3 flex flex-wrap items-end gap-3">
            <Field label="Month"><Input name="month" type="month" required defaultValue={now.slice(0, 7)} /></Field>
            <Field label="Category"><Input name="category" required maxLength={60} /></Field>
            <Field label="Amount"><Input name="amount" inputMode="decimal" required /></Field>
          </ActionForm>
        )}
        {canEdit && data.lines.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-3">
            {data.lines.map((line) => (
              <li key={line.id}>
                <ActionForm action={deleteBudget.bind(null, workspace)} submit={`Remove ${line.category} budget`} variant="danger">
                  <input type="hidden" name="lineId" value={line.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Entries">
        {data.transactions.length === 0 ? (
          <Empty>No entries yet. Add your recent expenses to see your burn.</Empty>
        ) : (
          <Table head={["Date", "Type", "Category", "Description", "Amount", ""]}>
            {data.transactions.slice(0, SHOWN).map((t) => (
              <tr key={t.id}>
                <td className="whitespace-nowrap">{formatDate(t.date)}</td>
                <td>{t.kind === "funding" ? "raised" : t.kind}</td>
                <td>{t.category}</td>
                <td>{t.description}</td>
                <td className="whitespace-nowrap text-right">{t.kind === "expense" ? "−" : "+"}{money(t.amountMinor)}</td>
                <td>
                  {canEdit && (
                    <ActionForm action={deleteTransaction.bind(null, workspace)} submit="Delete" submitLabel={`Delete ${t.category} entry of ${formatDate(t.date)}`} variant="danger" confirm="Delete this entry?">
                      <input type="hidden" name="transactionId" value={t.id} />
                    </ActionForm>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
        {data.transactions.length > SHOWN && <p className="mt-2 text-xs text-muted">Showing the latest {SHOWN} of {data.transactions.length} entries. All of them count towards the totals.</p>}
      </Card>

      {data.snapshots.length > 0 && (
        <Card title="Recorded balances">
          <ul className="space-y-1 text-sm">
            {data.snapshots.slice(0, 6).map((s) => (
              <li key={s.date.toISOString()} className="flex items-center gap-3">
                <span>{formatDate(s.date)}: {money(s.amountMinor)}</span>
                {canEdit && (
                  <ActionForm action={deleteBalance.bind(null, workspace)} submit="Delete" submitLabel={`Delete balance of ${formatDate(s.date)}`} variant="danger" confirm="Delete this balance?">
                    <input type="hidden" name="date" value={toDateInput(s.date)} />
                  </ActionForm>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
