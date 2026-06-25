export const WORKFORCE_ROLES = ["ADMIN", "FARM_MANAGER", "STAFF", "VIEWER"] as const;

export type WorkforceRole = (typeof WORKFORCE_ROLES)[number];

export type AppRole = WorkforceRole | "SUPER_ADMIN";

export const DEFAULT_WORKFORCE_ROLE: WorkforceRole = "STAFF";

export function isWorkforceRole(role: string): role is WorkforceRole {
  return WORKFORCE_ROLES.includes(role as WorkforceRole);
}

export function isAppRole(role: string): role is AppRole {
  return role === "SUPER_ADMIN" || isWorkforceRole(role);
}
