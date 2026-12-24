import { growth } from "./growth";
import { idea } from "./idea";
import { launch } from "./launch";
import { mvp } from "./mvp";
import type { ChecklistItem } from "./types";

export const CHECKLISTS = [idea, mvp, launch, growth] as const;

export const ITEMS = new Map<string, ChecklistItem>(CHECKLISTS.flatMap((c) => c.items.map((i) => [i.id, i] as const)));

export const ADVICE_NOTICE =
  "General information for startups in India, not legal, tax or financial advice. Rules depend on your entity type and state and they change, so confirm with a chartered accountant or company secretary.";
