import { isFreeSubscriptionPlan } from "./subscription-plans";

export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: true,
    canViewCrops: true,
    canManageCrops: true,
    canRegisterCrops: true,
    canViewLivestock: true,
    canManageLivestock: true,
    canDeleteLivestock: true,
    canViewInventory: true,
    canManageInventory: true,
    canRecordInventory: true,
    canRegisterEquipment: true,
    canViewTasks: true,
    canCreateTasks: true,
    canManageTasks: true,
    canCompleteAssignedTasks: true,
    canDeleteTasks: true,
    canViewAnalytics: true,
    canManageUsers: true,
    canManageSubscription: true,
    canManageSettings: true,
    canChangePassword: true,
    canManageNotificationPreferences: true,
    canManagePlatform: true,
    canViewOnboarding: true,
    canUseChatAssistant: true,
    canManageMarketplace: true,
    canViewMarketplace: true,
    readOnly: false,
  },
  ADMIN: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: true,
    canViewCrops: true,
    canManageCrops: true,
    canRegisterCrops: true,
    canViewLivestock: true,
    canManageLivestock: true,
    canDeleteLivestock: true,
    canViewInventory: true,
    canManageInventory: true,
    canRecordInventory: true,
    canRegisterEquipment: true,
    canViewTasks: true,
    canCreateTasks: true,
    canManageTasks: true,
    canCompleteAssignedTasks: true,
    canDeleteTasks: true,
    canViewAnalytics: true,
    canManageUsers: true,
    canManageSubscription: true,
    canManageSettings: true,
    canChangePassword: true,
    canManageNotificationPreferences: true,
    canManagePlatform: false,
    canViewOnboarding: true,
    canUseChatAssistant: true,
    canManageMarketplace: true,
    canViewMarketplace: true,
    readOnly: false,
  },
  FARM_MANAGER: {
    canViewDashboard: true,
    canViewFarms: true,
    canManageFarms: true,
    canViewCrops: true,
    canManageCrops: true,
    canRegisterCrops: true,
    canViewLivestock: true,
    canManageLivestock: true,
    canDeleteLivestock: false,
    canViewInventory: true,
    canManageInventory: true,
    canRecordInventory: true,
    canRegisterEquipment: true,
    canViewTasks: true,
    canCreateTasks: true,
    canManageTasks: true,
    canCompleteAssignedTasks: true,
    canDeleteTasks: false,
    canViewAnalytics: true,
    canManageUsers: false,
    canManageSubscription: false,
    canManageSettings: true,
    canChangePassword: true,
    canManageNotificationPreferences: true,
    canManagePlatform: false,
    canViewOnboarding: true,
    canUseChatAssistant: true,
    canManageMarketplace: true,
    canViewMarketplace: true,
    readOnly: false,
  },
  STAFF: {
    canViewDashboard: true,
    canViewFarms: false,
    canManageFarms: false,
    canViewCrops: false,
    canManageCrops: false,
    canRegisterCrops: false,
    canViewLivestock: false,
    canManageLivestock: false,
    canDeleteLivestock: false,
    canViewInventory: true,
    canManageInventory: false,
    canRecordInventory: true,
    canRegisterEquipment: true,
    canViewTasks: true,
    canCreateTasks: false,
    canManageTasks: false,
    canCompleteAssignedTasks: true,
    canDeleteTasks: false,
    canViewAnalytics: false,
    canManageUsers: false,
    canManageSubscription: false,
    canManageSettings: true,
    canChangePassword: true,
    canManageNotificationPreferences: true,
    canManagePlatform: false,
    canViewOnboarding: false,
    canUseChatAssistant: false,
    canManageMarketplace: true,
    canViewMarketplace: true,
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
    canDeleteLivestock: false,
    canViewInventory: true,
    canManageInventory: false,
    canRecordInventory: false,
    canRegisterEquipment: false,
    canViewTasks: true,
    canCreateTasks: false,
    canManageTasks: false,
    canCompleteAssignedTasks: false,
    canDeleteTasks: false,
    canViewAnalytics: false,
    canManageUsers: false,
    canManageSubscription: false,
    canManageSettings: true,
    canChangePassword: true,
    canManageNotificationPreferences: true,
    canManagePlatform: false,
    canViewOnboarding: false,
    canUseChatAssistant: false,
    canManageMarketplace: false,
    canViewMarketplace: true,
    readOnly: true,
  },
} as const;

export type RoleKey = keyof typeof ROLE_PERMISSIONS;
export type PermissionKey = keyof (typeof ROLE_PERMISSIONS)[RoleKey];

export function formatRole(role?: string | null) {
  const labels: Record<string, string> = {
    SUPER_ADMIN: "Super Admin",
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

export function canAccessAnalytics(
  role: string | undefined | null,
  plan: string | undefined | null,
) {
  return canAccess(role, "canViewAnalytics") && !isFreeSubscriptionPlan(plan ?? "free");
}

export function isReadOnlyRole(role: string | undefined | null) {
  return canAccess(role, "readOnly");
}

export function canRecordInventory(role: string | undefined | null) {
  return canAccess(role, "canManageInventory") || canAccess(role, "canRecordInventory");
}

/** Maps app routes to the permission required to open the page */
function getRoutePermission(pathname: string): PermissionKey | null {
  if (pathname.startsWith("/admin")) {
    return "canManagePlatform";
  }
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
  if (pathname.startsWith("/profitability")) {
    return "canViewFarms";
  }
  if (pathname.startsWith("/marketplace")) {
    return null;  // Public — no auth required, like Jumia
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

export function canAccessRoute(
  pathname: string,
  role: string | undefined | null,
  plan?: string | null,
) {
  const permission = getRoutePermission(pathname);
  if (!permission) {
    return true;
  }
  if (permission === "canViewAnalytics") {
    return canAccessAnalytics(role, plan);
  }
  return canAccess(role, permission);
}

export function getDefaultRouteForRole(role: string | undefined | null) {
  if (canAccess(role, "canManagePlatform")) {
    return "/admin";
  }
  if (canAccess(role, "canViewDashboard")) {
    return "/dashboard";
  }
  if (canAccess(role, "canViewTasks")) {
    return "/tasks";
  }
  return "/login";
}
