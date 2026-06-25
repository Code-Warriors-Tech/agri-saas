import { DEFAULT_WORKFORCE_ROLE, WORKFORCE_ROLES, type WorkforceRole } from "./roles";
import { isSuperAdmin } from "./super-admin";

export { DEFAULT_WORKFORCE_ROLE, WORKFORCE_ROLES, type WorkforceRole };

export const ROLE_DESCRIPTIONS: Record<WorkforceRole, string> = {
  ADMIN: "Full platform access — manage team, farms, billing, and settings.",
  FARM_MANAGER: "Manage farm operations, livestock, inventory, and tasks; view crops and equipment.",
  STAFF: "Operational input — complete assigned tasks and log field activities.",
  VIEWER: "Read-only access to dashboards and reports.",
};

export function isValidWorkforceRole(role: string): role is WorkforceRole {
  return WORKFORCE_ROLES.includes(role as WorkforceRole);
}

export function canAssignRole(actorRole: string, targetRole: WorkforceRole) {
  if (isSuperAdmin(actorRole)) {
    return WORKFORCE_ROLES.includes(targetRole);
  }
  if (actorRole !== "ADMIN") {
    return false;
  }
  return WORKFORCE_ROLES.includes(targetRole);
}

export function canRemoveTeamMember(actorRole: string) {
  return actorRole === "ADMIN" || isSuperAdmin(actorRole);
}
