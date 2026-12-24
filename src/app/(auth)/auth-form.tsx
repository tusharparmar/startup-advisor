"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui";

type Result = { error?: string; message?: string };

export function AuthForm({ submit, onSubmit, children }: { submit: string; onSubmit: (form: FormData) => Promise<Result>; children: ReactNode }) {
  const [result, setResult] = useState<Result>({});
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setPending(true);
        setResult({});
        try {
          setResult(await onSubmit(data));
        } catch {
          setResult({ error: "Couldn't reach the server. Try again." });
        }
        setPending(false);
      }}
    >
      {children}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Please wait…" : submit}</Button>
      {result.error && <p role="alert" className="text-sm text-danger">{result.error}</p>}
      {result.message && <p role="status" className="text-sm text-success">{result.message}</p>}
    </form>
  );
}

