export const ROLE_PERMISSIONS = {
  ADMIN: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: true,
    canViewCrops: true,
    canManageCrops: true,
    canRegisterCrops: true,
    canViewLivestock: true,
    canManageLivestock: true,
    canViewInventory: true,
    canManageInventory: true,
    canRegisterEquipment: true,
    canViewTasks: true,
    canManageTasks: true,
    canViewAnalytics: true,
    canManageUsers: true,
    canManageSubscription: true,
    canManageSettings: true,
    readOnly: false,
  },
  FARM_MANAGER: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: true,
    canViewCrops: true,
    canManageCrops: true,
    canRegisterCrops: false,
    canViewLivestock: true,
    canManageLivestock: true,
    canViewInventory: true,
    canManageInventory: true,
    canRegisterEquipment: false,
    canViewTasks: true,
    canManageTasks: true,
    canViewAnalytics: true,
    canManageUsers: false,
    canManageSubscription: false,
    canManageSettings: true,
    readOnly: false,
  },
  STAFF: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: false,
    canViewCrops: true,
    canManageCrops: false,
    canRegisterCrops: false,
    canViewLivestock: true,
    canManageLivestock: false,
    canViewInventory: true,
    canManageInventory: false,
    canRegisterEquipment: false,
    canViewTasks: true,
    canManageTasks: true,
    canViewAnalytics: false,
    canManageUsers: false,
    canManageSubscription: false,
    canManageSettings: true,
    readOnly: false,
  },
  VIEWER: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: false,
    canViewCrops: true,
    canManageCrops: false,
    canRegisterCrops: false,
    canViewLivestock: true,
    canManageLivestock: false,
    canViewInventory: true,
    canManageInventory: false,
    canRegisterEquipment: false,
    canViewTasks: true,
    canManageTasks: false,
    canViewAnalytics: false,
    canManageUsers: false,
    canManageSubscription: false,
    canManageSettings: true,
    readOnly: true,
  },
} as const;

export type RoleKey = keyof typeof ROLE_PERMISSIONS;
export type PermissionKey = keyof (typeof ROLE_PERMISSIONS)[RoleKey];

export function formatRole(role?: string | null) {
  const labels: Record<string, string> = {
    ADMIN: "Administrator",
    FARM_MANAGER: "Farm Manager",
    STAFF: "Staff",
    VIEWER: "Viewer",
  };
  return labels[role ?? ""] ?? "Farm Manager";
}

export function canAccess(role: string | undefined | null, permission: PermissionKey) {
  const key = (role ?? "VIEWER") as RoleKey;
  const permissions = ROLE_PERMISSIONS[key];
  if (!permissions) {
    return false;
  }
  return Boolean(permissions[permission]);
}

export function isReadOnlyRole(role: string | undefined | null) {
  return canAccess(role, "readOnly");
}

/** Maps app routes to the permission required to open the page */
export function getRoutePermission(pathname: string): PermissionKey | null {
  if (pathname === "/dashboard" || pathname === "/") {
    return "canViewDashboard";
  }
  if (pathname.startsWith("/team")) {
    return "canManageUsers";
  }
  if (pathname.startsWith("/subscription")) {
    return "canManageSubscription";
  }
  if (pathname.startsWith("/analytics")) {
    return "canViewAnalytics";
  }
  if (pathname.startsWith("/farms")) {
    return "canViewFarms";
  }
  if (pathname.startsWith("/crops")) {
    return "canViewCrops";
  }
  if (pathname.startsWith("/livestock")) {
    return "canViewLivestock";
  }
  if (pathname.startsWith("/inventory") || pathname.startsWith("/equipment")) {
    return "canViewInventory";
  }
  if (pathname.startsWith("/tasks")) {
    return "canViewTasks";
  }
  if (pathname.startsWith("/settings") || pathname.startsWith("/notifications")) {
    return "canManageSettings";
  }
  return "canViewDashboard";
}

export function canAccessRoute(pathname: string, role: string | undefined | null) {
  const permission = getRoutePermission(pathname);
  if (!permission) {
    return true;
  }
  return canAccess(role, permission);
}

export function getDefaultRouteForRole(role: string | undefined | null) {
  if (canAccess(role, "canViewDashboard")) {
    return "/dashboard";
  }
  if (canAccess(role, "canViewTasks")) {
    return "/tasks";
  }
  return "/login";
}

export const ROLE_SUMMARIES: Record<RoleKey, string> = {
  ADMIN: "Full access — register crops and equipment, manage team, billing, and analytics.",
  FARM_MANAGER: "Manage farms, livestock, inventory, and tasks; view crops and equipment.",
  STAFF: "View operations and update assigned tasks.",
  VIEWER: "Read-only access to dashboards and operational data.",
};
