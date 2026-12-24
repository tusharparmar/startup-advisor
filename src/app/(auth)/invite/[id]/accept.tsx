"use client";

import { authClient } from "@/lib/auth-client";
import { AuthForm } from "../../auth-form";

export function AcceptInvite({ id, workspace, slug }: { id: string; workspace: string; slug: string }) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Join {workspace}</h1>
      <AuthForm
        submit="Accept invitation"
        onSubmit={async () => {
          const { error } = await authClient.organization.acceptInvitation({ invitationId: id });
          if (error) return { error: error.message ?? "Couldn't accept the invitation." };
          // Full load so the new session applies everywhere.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign(`/w/${slug}`);
          return {};
        }}
      >
        <p className="text-sm text-muted">Accept to see this startup&apos;s workspace.</p>
      </AuthForm>
    </>
  );
}
