"use client";

import { useAuth } from "./AuthProvider";

const roleLabels: Record<string, string> = {
  ADMIN: "Admin",
  FARM_MANAGER: "Farm Manager",
  STAFF: "Staff",
  VIEWER: "Viewer",
};

export function RoleBadge() {
  const { user } = useAuth();
  const role = user?.role ?? "FARM_MANAGER";
  const label = roleLabels[role] ?? "Farm Manager";

  return <span className="role-badge">{label}</span>;
}
