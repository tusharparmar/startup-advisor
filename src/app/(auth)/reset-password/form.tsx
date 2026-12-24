"use client";

import { Field, Input } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { AuthForm } from "../auth-form";

export function ResetForm({ token }: { token: string }) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Choose a new password</h1>
      <AuthForm
        submit="Save password"
        onSubmit={async (form) => {
          const { error } = await authClient.resetPassword({ newPassword: String(form.get("password")), token });
          if (error) return { error: error.message ?? "This link is no longer valid." };
          // Full load so the new session applies everywhere.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/sign-in");
          return {};
        }}
      >
        <Field label="New password" hint="At least 8 characters"><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
      </AuthForm>
    </>
  );
}
