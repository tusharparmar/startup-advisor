import type { Metadata } from "next";
import { safeNext } from "@/lib/safe-next";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: "Create account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <SignUpForm next={safeNext((await searchParams).next)} />;
}
