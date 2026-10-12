"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  FiBarChart2,
  FiChevronRight,
  FiGrid,
  FiActivity,
  FiHelpCircle,
  FiHome,
  FiLogOut,
  FiMap,
  FiSettings,
  FiPackage,
  FiShoppingBag,
  FiUsers,
  FiCheckSquare,
  FiBell,
  FiTool,
  FiDollarSign,
  FiTrendingUp,
  FiSidebar,
  FiShield,
} from "react-icons/fi";
import { canAccess, canAccessRoute } from "../lib/permissions";
import { isSuperAdmin } from "../lib/super-admin";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { BrandLogo } from "./BrandLogo";
import { LanguageSelector, useLanguage } from "./LanguageSelector";

const navItems = [
  { labelKey: "admin", descKey: "nav.adminDesc", href: "/admin", icon: FiShield, permission: "canManagePlatform" as const },
  { labelKey: "dashboard", descKey: "nav.dashboardDesc", href: "/dashboard", icon: FiHome, permission: undefined },
  { labelKey: "farms", descKey: "nav.farmsDesc", href: "/farms", icon: FiMap, permission: "canViewFarms" as const },
  { labelKey: "crops", descKey: "nav.cropsDesc", href: "/crops", icon: FiGrid, permission: "canViewCrops" as const },
  { labelKey: "livestock", descKey: "nav.livestockDesc", href: "/livestock", icon: FiActivity, permission: "canViewLivestock" as const },
  { labelKey: "tasks", descKey: "nav.tasksDesc", href: "/tasks", icon: FiCheckSquare, permission: "canViewTasks" as const },
  { labelKey: "inventory", descKey: "nav.inventoryDesc", href: "/inventory", icon: FiPackage, permission: "canViewInventory" as const },
  { labelKey: "equipment", descKey: "nav.equipmentDesc", href: "/equipment", icon: FiTool, permission: "canViewInventory" as const },
  { labelKey: "marketplace", descKey: "nav.marketplaceDesc", href: "/marketplace", icon: FiShoppingBag, permission: undefined },
  { labelKey: "Operations", descKey: "Track plots, logs, and field work", href: "/operations", icon: FiActivity, permission: undefined },
  { labelKey: "analytics", descKey: "nav.analyticsDesc", href: "/analytics", icon: FiBarChart2, permission: "canViewAnalytics" as const },
  { labelKey: "team", descKey: "nav.teamDesc", href: "/team", icon: FiUsers, permission: "canManageUsers" as const },
  { labelKey: "subscription", descKey: "nav.subscriptionDesc", href: "/subscription", icon: FiDollarSign, permission: "canManageSubscription" as const },
  { labelKey: "Profitability", descKey: "Compare recorded income and costs", href: "/profitability", icon: FiTrendingUp, permission: "canViewFarms" as const },
  { labelKey: "settings", descKey: "nav.settingsDesc", href: "/settings", icon: FiSettings, permission: undefined },
];

const SUPER_ADMIN_NAV_HREFS = new Set(["/admin", "/settings"]);

export function Sidebar() {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const { t } = useLanguage();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const superAdmin = isSuperAdmin(user?.role);
  const homeHref = superAdmin ? "/admin" : "/dashboard";

  const visibleNavItems = navItems.filter((item) => {
    if (superAdmin) {
      return SUPER_ADMIN_NAV_HREFS.has(item.href);
    }
    return canAccessRoute(item.href, user?.role, user?.organization?.plan);
  });

  return (
    <aside className={`sidebar${isCollapsed ? " collapsed" : ""}`}>
      <div className="sidebar-top">
        <Link href={homeHref} className="sidebar-brand" aria-label={t("nav.homeAria")}>
          <BrandLogo variant={isCollapsed ? "sidebarCollapsed" : "sidebar"} />
        </Link>

        <div className="sidebar-top-actions">
          <Button
            variant="sidebar"
            type="button"
            onClick={() => setIsCollapsed((current) => !current)}
            aria-label={isCollapsed ? t("nav.expandSidebar") : t("nav.collapseSidebar")}
            title={isCollapsed ? t("nav.expandSidebar") : t("nav.collapseSidebar")}
          >
            {isCollapsed ? <FiChevronRight aria-hidden="true" /> : <FiSidebar aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {!isCollapsed ? <LanguageSelector /> : null}

      <nav className="sidebar-nav" aria-label="Primary navigation">
        <div className="nav-heading">{superAdmin ? t("admin.title") : t("nav.mainMenu")}</div>
        <ul className="nav-list">
          {visibleNavItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              const label = t(item.labelKey);
              const description = t(item.descKey);

              return (
                <li key={item.href}>
                  <Link
                    className={`nav-link${isActive ? " active" : ""}`}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    title={isCollapsed ? `${label} - ${description}` : undefined}
                  >
                    <span className="nav-icon" aria-hidden="true">
                      <Icon />
                    </span>
                    <span className="nav-copy">
                      <span className="nav-label">{label}</span>
                      <span className="nav-description">{description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
        </ul>
      </nav>

      {!superAdmin ? (
      <div className="sidebar-section">
        <Link
          className={`nav-link${pathname === "/notifications" ? " active" : ""}`}
          href="/notifications"
          title={isCollapsed ? t("notifications") : undefined}
          aria-current={pathname === "/notifications" ? "page" : undefined}
        >
          <span className="nav-icon" aria-hidden="true">
            <FiBell />
          </span>
          <span className="nav-copy">
            <span className="nav-label">{t("notifications")}</span>
            <span className="nav-description">{t("nav.notificationsDesc")}</span>
          </span>
        </Link>
      </div>
      ) : null}

      <div className="sidebar-support">
        <FiHelpCircle className="sidebar-support-icon" aria-hidden="true" />
        <div>
          <strong>{user?.name ?? t("nav.defaultUserName")}</strong>
          <span>{user?.email ?? t("nav.signedIn")}</span>
        </div>
        <Button variant="logout" type="button" onClick={logout} title={t("signOut")}>
          <FiLogOut aria-hidden="true" />
          <span>{t("signOut")}</span>
        </Button>
      </div>
    </aside>
  );
}
