import type { Metadata } from "next";
import { ResetForm } from "./form";

export const metadata: Metadata = { title: "New password" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <ResetForm token={(await searchParams).token ?? ""} />;
}
