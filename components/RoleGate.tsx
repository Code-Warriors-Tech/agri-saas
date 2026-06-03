"use client";

import type { ReactNode } from "react";
import { usePermissions } from "../hooks/usePermissions";
import type { PermissionKey } from "../lib/permissions";

type RoleGateProps = {
  permission: PermissionKey;
  children: ReactNode;
  fallback?: ReactNode;
};

export function RoleGate({ permission, children, fallback = null }: RoleGateProps) {
  const { can } = usePermissions();

  if (!can(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
