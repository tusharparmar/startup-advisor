import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins/organization";
import { db } from "./db";
import { sendMail } from "./mail";
import { accessControl, roles } from "./auth-roles";
import { workspaceName, workspaceSlug } from "./workspace-rules";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const auth = betterAuth({
  baseURL,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Invitations are matched by email address, so the address must be proven.
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Reset your password",
        text: `Reset your Startup Advisor password:\n\n${url}\n\nIf you didn't ask for this, ignore this email.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Confirm your email",
        text: `Confirm your email to start using Startup Advisor:\n\n${url}`,
      });
    },
  },
  plugins: [
    organization({
      ac: accessControl,
      roles,
      creatorRole: "owner",
      requireEmailVerificationOnInvitation: true,
      cancelPendingInvitationsOnReInvite: true,
      sendInvitationEmail: async (data) => {
        await sendMail({
          to: data.email,
          subject: `Join ${data.organization.name} on Startup Advisor`,
          text: `${data.inviter.user.name} invited you to ${data.organization.name}.\n\n${baseURL}/invite/${data.id}`,
        });
      },
      organizationHooks: {
        beforeCreateOrganization: async ({ organization }) => {
          if (!workspaceName.safeParse(organization.name).success || !workspaceSlug.safeParse(organization.slug).success) {
            throw new APIError("BAD_REQUEST", { message: "Invalid workspace name or URL." });
          }
        },
        beforeUpdateOrganization: async ({ organization }) => {
          if (organization.slug !== undefined && !workspaceSlug.safeParse(organization.slug).success) {
            throw new APIError("BAD_REQUEST", { message: "Invalid workspace URL." });
          }
        },
        afterCreateOrganization: async ({ organization }) => {
          await db.workspaceProfile.create({ data: { workspaceId: organization.id } });
        },
      },
    }),
    nextCookies(),
  ],
});
