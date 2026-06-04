import { UserRole } from "@prisma/client";

export const WORKFORCE_ROLES: UserRole[] = [
  UserRole.ADMIN,
  UserRole.FARM_MANAGER,
  UserRole.STAFF,
  UserRole.VIEWER,
];

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: "Full platform access — manage team, farms, billing, and settings.",
  FARM_MANAGER: "Manage farm operations, livestock, inventory, and tasks; view crops and equipment.",
  STAFF: "Operational input — complete assigned tasks and log field activities.",
  VIEWER: "Read-only access to dashboards and reports.",
};

export function isValidWorkforceRole(role: string): role is UserRole {
  return WORKFORCE_ROLES.includes(role as UserRole);
}

export function canAssignRole(actorRole: UserRole, targetRole: UserRole) {
  if (actorRole !== UserRole.ADMIN) {
    return false;
  }
  return WORKFORCE_ROLES.includes(targetRole);
}
