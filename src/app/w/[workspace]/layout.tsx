import Link from "next/link";
import { db } from "@/lib/db";
import type { Area } from "@/lib/permissions";
import { requireWorkspace } from "@/lib/workspace";
import { Nav } from "./nav";

const LINKS: { href: string; label: string; area?: Area }[] = [
  { href: "", label: "Dashboard" },
  { href: "/goals", label: "Goals", area: "goals" },
  { href: "/guidance", label: "What to do", area: "guidance" },
  { href: "/finance", label: "Finance", area: "finance" },
  { href: "/fundraising", label: "Fundraising", area: "fundraising" },
  { href: "/fundraising/cap-table", label: "Cap table", area: "captable" },
  { href: "/team", label: "Team", area: "team" },
  { href: "/legal", label: "Legal", area: "legal" },
  { href: "/settings", label: "Settings" },
];

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ workspace: string }> }) {
  const ws = await requireWorkspace((await params).workspace);
  const others = await db.member.findMany({
    where: { userId: ws.user.id, organizationId: { not: ws.workspaceId } },
    include: { organization: true },
  });
  const links = LINKS.filter((l) => !l.area || ws.can(l.area)).map(({ href, label }) => ({ href, label }));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 md:flex-row">
      <aside className="min-w-0 md:w-52 md:shrink-0">
        <p className="truncate px-3 text-lg font-semibold">{ws.name}</p>
        <p className="mb-2 px-3 text-xs text-muted">{ws.user.name} · {ws.role}</p>
        <Nav base={`/w/${ws.slug}`} links={links} />
        <div className="mt-2 px-3 text-xs">
          {others.map((m) => (
            <Link key={m.id} href={`/w/${m.organization.slug}`} className="block py-1 text-muted underline">
              Switch to {m.organization.name}
            </Link>
          ))}
          <Link href="/onboarding" className="block py-1 text-muted underline">New workspace</Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1 space-y-4">{children}</main>
    </div>
  );
}
