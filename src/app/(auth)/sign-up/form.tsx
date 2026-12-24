"use client";

import Link from "next/link";
import { Field, Input } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { AuthForm } from "../auth-form";

export function SignUpForm({ next }: { next: string }) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Create account</h1>
      <AuthForm
        submit="Create account"
        onSubmit={async (form) => {
          const { error } = await authClient.signUp.email({
            name: String(form.get("name")),
            email: String(form.get("email")),
            password: String(form.get("password")),
            callbackURL: next,
          });
          if (error) return { error: error.message ?? "Couldn't create the account." };
          return { message: "Check your email for a link to confirm your address." };
        }}
      >
        <Field label="Your name"><Input name="name" autoComplete="name" required maxLength={80} /></Field>
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" hint="At least 8 characters"><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
      </AuthForm>
      <p className="mt-4 text-sm">
        <Link className="text-primary underline" href={`/sign-in?next=${encodeURIComponent(next)}`}>I already have an account</Link>
      </p>
    </>
  );
}
