"use client";

import Link from "next/link";
import { Field, Input } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { AuthForm } from "../auth-form";

export function SignInForm({ next }: { next: string }) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Sign in</h1>
      <AuthForm
        submit="Sign in"
        onSubmit={async (form) => {
          const { error } = await authClient.signIn.email({
            email: String(form.get("email")),
            password: String(form.get("password")),
            callbackURL: next,
          });
          if (error?.status === 403) return { error: "Confirm your email first. We've sent you a new link." };
          if (error) return { error: error.message ?? "Couldn't sign in." };
          window.location.assign(next);
          return {};
        }}
      >
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      </AuthForm>
      <p className="mt-4 flex justify-between text-sm">
        <Link className="text-primary underline" href={`/sign-up?next=${encodeURIComponent(next)}`}>Create account</Link>
        <Link className="text-primary underline" href="/forgot-password">Forgot password?</Link>
      </p>
    </>
  );
}
