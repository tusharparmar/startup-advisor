"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/action";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { slugify, workspaceName } from "@/lib/workspace-rules";

export async function createWorkspace(_: FormState, form: FormData): Promise<FormState> {
  if (!(await getSessionUser())) return { error: "Please sign in again." };
  const name = workspaceName.safeParse(form.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };

  const base = slugify(name.data) || "startup";
  const taken = await db.organization.count({ where: { slug: base } });
  const slug = taken || base.length < 2 ? `${base}-${crypto.randomUUID().slice(0, 6)}` : base;

  await auth.api.createOrganization({ body: { name: name.data, slug }, headers: await headers() });
  redirect(`/w/${slug}`);
}
