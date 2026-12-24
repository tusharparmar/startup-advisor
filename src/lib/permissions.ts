export const ROLES = ["owner", "admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export const AREAS = ["goals", "guidance", "finance", "fundraising", "captable", "team", "salaries", "legal"] as const;
export type Area = (typeof AREAS)[number];

/** Areas a member can only see when an owner grants it. */
export const GRANTABLE = ["finance", "fundraising", "captable", "salaries"] as const satisfies readonly Area[];

export type Level = "read" | "write";

export function can(role: Role, grants: readonly string[], area: Area, level: Level): boolean {
  if (role === "owner" || role === "admin") return true;
  if (area === "goals" || area === "guidance") return true;
  if (area === "team" || area === "legal") return level === "read";
  return level === "read" && grants.includes(area);
}

export function toRole(value: string): Role {
  return (ROLES as readonly string[]).includes(value) ? (value as Role) : "member";
}
