"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

export function Nav({ base, links }: { base: string; links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:flex-col">
      {links.map(({ href, label }) => {
        const full = `${base}${href}`;
        const active = href ? pathname.startsWith(full) : pathname === base;
        return (
          <Link key={href} href={full} aria-current={active ? "page" : undefined} className={cn("whitespace-nowrap rounded-md px-3 py-2 text-sm", active ? "bg-primary text-primary-foreground" : "hover:bg-background")}>
            {label}
          </Link>
        );
      })}
      <button
        type="button"
        className="whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-background"
        onClick={async () => {
          await authClient.signOut();
          router.push("/sign-in");
          router.refresh();
        }}
      >
        Sign out
      </button>
    </nav>
  );
}
