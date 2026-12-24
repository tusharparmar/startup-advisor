import type { Stage } from "@/generated/prisma/enums";

export type ItemModule = "general" | "finance" | "fundraising" | "team" | "legal";

export type ChecklistItem = {
  /** Progress is stored against this. Never reuse or rename one. */
  id: string;
  title: string;
  why: string;
  module: ItemModule;
  /** Legal, tax or financial content: the UI shows the advice notice. */
  regulated?: boolean;
};

export type Checklist = { stage: Stage; title: string; summary: string; items: readonly ChecklistItem[] };
