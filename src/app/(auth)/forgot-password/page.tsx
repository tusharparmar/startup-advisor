"use client";

import Link from "next/link";
import { Field, Input } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { AuthForm } from "../auth-form";

export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Reset password</h1>
      <AuthForm
        submit="Send reset link"
        onSubmit={async (form) => {
          const { error } = await authClient.requestPasswordReset({
            email: String(form.get("email")),
            redirectTo: "/reset-password",
          });
          if (error) return { error: error.message ?? "Couldn't send the link." };
          return { message: "If that address has an account, a reset link is on its way." };
        }}
      >
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
      </AuthForm>
      <p className="mt-4 text-sm"><Link className="text-primary underline" href="/sign-in">Back to sign in</Link></p>
    </>
  );
}
