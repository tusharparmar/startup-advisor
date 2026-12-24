import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getSessionUser } from "@/lib/session";
import { buttonClass } from "@/components/ui";
import { AcceptInvite } from "./accept";

export const metadata: Metadata = { title: "Invitation" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  const next = encodeURIComponent(`/invite/${id}`);

  if (!user) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">You&apos;ve been invited</h1>
        <p className="text-sm text-muted">Sign in or create an account with the email address that received the invitation.</p>
        <div className="flex gap-2">
          <Link className={buttonClass()} href={`/sign-up?next=${next}`}>Create account</Link>
          <Link className={buttonClass("outline")} href={`/sign-in?next=${next}`}>Sign in</Link>
        </div>
      </div>
    );
  }

  const invitation = await auth.api
    .getInvitation({ query: { id }, headers: await headers() })
    .catch(() => null);

  if (!invitation) {
    return (
      <div className="space-y-2">
        <h1 className="text-xl font-semibold">Invitation not available</h1>
        <p className="text-sm text-muted">
          It may have expired or been cancelled, or it was sent to a different address than {user.email}.
        </p>
        <Link href="/" className="text-primary underline">Go home</Link>
      </div>
    );
  }

  return <AcceptInvite id={id} workspace={invitation.organizationName} slug={invitation.organizationSlug} />;
}
