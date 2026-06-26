"use client";

import { useMemo } from "react";
import { useAuth } from "../components/AuthProvider";
import {
  canAccess,
  canAccessRoute,
  formatRole,
  isReadOnlyRole,
  type PermissionKey,
} from "../lib/permissions";

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role;

  return useMemo(
    () => ({
      role,
      roleLabel: formatRole(role),
      isReadOnly: isReadOnlyRole(role),
      can: (permission: PermissionKey) => canAccess(role, permission),
      canAccessRoute: (pathname: string) =>
        canAccessRoute(pathname, role, user?.organization?.plan),
    }),
    [role, user?.organization?.plan]
  );
}
