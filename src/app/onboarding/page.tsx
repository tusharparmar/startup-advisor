import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Field, Input } from "@/components/ui";
import { getSessionUser } from "@/lib/session";
import { createWorkspace } from "./actions";

export const metadata: Metadata = { title: "Create workspace" };

export default async function Page() {
  if (!(await getSessionUser())) redirect("/sign-in");
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <div className="rounded-lg border border-border bg-surface p-6">
        <h1 className="text-xl font-semibold">Set up your startup</h1>
        <p className="mb-4 text-sm text-muted">A workspace is private to you and the people you invite.</p>
        <ActionForm action={createWorkspace} submit="Create workspace" className="space-y-4">
          <Field label="Startup name"><Input name="name" required maxLength={60} /></Field>
        </ActionForm>
      </div>
    </main>
  );
}
