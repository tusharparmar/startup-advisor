import type { Metadata } from "next";
import { safeNext } from "@/lib/safe-next";
import { SignInForm } from "./form";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <SignInForm next={safeNext((await searchParams).next)} />;
}
