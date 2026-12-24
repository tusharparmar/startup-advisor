// Date-only values are Date objects at UTC midnight, matching Prisma's @db.Date.

export const TIME_ZONE = "Asia/Kolkata";

export function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && toDateInput(date) === value ? date : null;
}

export function toDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today's calendar date in India. */
export function today(now: Date = new Date()): Date {
  const text = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
  return new Date(`${text}T00:00:00Z`);
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export function formatMonth(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export function monthStart(date: Date, offset = 0): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

/** Adds months, landing on `day` or the month's last day if shorter. */
export function addMonths(date: Date, months: number, day = date.getUTCDate()): Date {
  const first = monthStart(date, months);
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(day, last)));
}
