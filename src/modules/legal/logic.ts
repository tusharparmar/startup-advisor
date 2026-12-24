import { addDays, addMonths } from "@/lib/dates";

export const CATEGORIES = { company: "Company filing", tax: "Tax", payroll: "Payroll", contract: "Contract", other: "Other" } as const;
export const DOC_TYPES = { incorporation: "Incorporation", contract: "Contract", ip: "Intellectual property", tax: "Tax", other: "Other" } as const;
export const REPEATS = { none: "Once", monthly: "Every month", quarterly: "Every quarter", yearly: "Every year" } as const;
export type Repeat = keyof typeof REPEATS;

export function nextDueDate(due: Date, repeat: Repeat, anchorDay: number): Date | null {
  const months = { none: 0, monthly: 1, quarterly: 3, yearly: 12 }[repeat];
  return months ? addMonths(due, months, anchorDay) : null;
}

export function dueState(due: Date, today: Date): "overdue" | "soon" | "later" {
  if (due < today) return "overdue";
  return due <= addDays(today, 30) ? "soon" : "later";
}
