import { db } from "@/lib/db";
import { requireWorkspace } from "@/lib/workspace";
import { committedTotal, ownership } from "./logic";

export async function getPipeline(slug: string) {
  const ws = await requireWorkspace(slug, "fundraising");
  const where = { workspaceId: ws.workspaceId };
  const [rounds, investors, dataRoom] = await Promise.all([
    db.fundingRound.findMany({ where, include: { investors: true }, orderBy: { createdAt: "desc" } }),
    db.investor.findMany({ where, include: { round: true }, orderBy: [{ nextStepDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }] }),
    db.dataRoomProgress.findMany({ where }),
  ]);
  return {
    rounds: rounds.map((r) => ({ ...r, committedMinor: committedTotal(r.investors) })),
    investors,
    dataRoom: new Set(dataRoom.map((d) => d.itemId)),
  };
}

export async function getCapTable(slug: string) {
  const ws = await requireWorkspace(slug, "captable");
  const entries = await db.capTableEntry.findMany({ where: { workspaceId: ws.workspaceId }, orderBy: [{ shares: "desc" }, { holderName: "asc" }] });
  return ownership(entries);
}
