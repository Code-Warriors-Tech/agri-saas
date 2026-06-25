"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { 
  FiBarChart2, 
  FiChevronRight,
  FiArrowLeft,
  FiGrid,
  FiActivity,
  FiHelpCircle, 
  FiHome, 
  FiLogOut, 
  FiMap, 
  FiSettings,
  FiPackage,
  FiUsers,
  FiCheckSquare,
  FiBell,
  FiTool,
  FiDollarSign,
  FiSidebar
} from "react-icons/fi";
import { canAccess } from "../lib/permissions";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { BrandLogo } from "./BrandLogo";
import { LanguageSelector, useLanguage } from "./LanguageSelector";

const navItems = [
  { labelKey: "dashboard", href: "/dashboard", icon: FiHome, description: "Overview", permission: undefined },
  { labelKey: "farms", href: "/farms", icon: FiMap, description: "Farm management", permission: "canViewFarms" as const },
  { labelKey: "crops", href: "/crops", icon: FiGrid, description: "Crop tracking", permission: "canViewCrops" as const },
  { labelKey: "livestock", href: "/livestock", icon: FiActivity, description: "Herd & animal tracking", permission: "canViewLivestock" as const },
  { labelKey: "tasks", href: "/tasks", icon: FiCheckSquare, description: "Task management", permission: "canViewTasks" as const },
  { labelKey: "inventory", href: "/inventory", icon: FiPackage, description: "Resources", permission: "canManageInventory" as const },
  { labelKey: "equipment", href: "/equipment", icon: FiTool, description: "Machinery", permission: "canManageInventory" as const },
  { labelKey: "analytics", href: "/analytics", icon: FiBarChart2, description: "Reports", permission: "canViewAnalytics" as const },
  { labelKey: "team", href: "/team", icon: FiUsers, description: "Workforce", permission: "canManageUsers" as const },
  { labelKey: "subscription", href: "/subscription", icon: FiDollarSign, description: "Billing", permission: "canManageSubscription" as const },
  { labelKey: "settings", href: "/settings", icon: FiSettings, description: "Account", permission: undefined },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();
  const { t } = useLanguage();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside className={`sidebar${isCollapsed ? " collapsed" : ""}`}>
      <div className="sidebar-top">
        <Link href="/dashboard" className="sidebar-brand" aria-label="AgriSaaS home">
          <BrandLogo variant={isCollapsed ? "sidebarCollapsed" : "sidebar"} />
        </Link>

        <div className="sidebar-top-actions">
          <Button
            variant="sidebar"
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            title="Go back"
          >
            <FiArrowLeft aria-hidden="true" />
          </Button>
          <Button
            variant="sidebar"
            type="button"
            onClick={() => setIsCollapsed((current) => !current)}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <FiChevronRight aria-hidden="true" /> : <FiSidebar aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {!isCollapsed ? <LanguageSelector /> : null}

      <nav className="sidebar-nav" aria-label="Primary navigation">
        <div className="nav-heading">Main Menu</div>
        <ul className="nav-list">
          {navItems
            .filter((item) => item.permission === undefined || canAccess(user?.role, item.permission))
            .map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            const label = t(item.labelKey);

            return (
              <li key={item.href}>
                <Link
                  className={`nav-link${isActive ? " active" : ""}`}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  title={isCollapsed ? `${label} - ${item.description}` : undefined}
                >
                  <span className="nav-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="nav-copy">
                    <span className="nav-label">{label}</span>
                    <span className="nav-description">{item.description}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-section">
        <Link
          className={`nav-link${pathname === "/notifications" ? " active" : ""}`}
          href="/notifications"
          title={isCollapsed ? "Notifications" : undefined}
          aria-current={pathname === "/notifications" ? "page" : undefined}
        >
          <span className="nav-icon" aria-hidden="true">
            <FiBell />
          </span>
          <span className="nav-copy">
            <span className="nav-label">Notifications</span>
            <span className="nav-description">Alerts & reminders</span>
          </span>
        </Link>
      </div>

      <div className="sidebar-support">
        <FiHelpCircle className="sidebar-support-icon" aria-hidden="true" />
        <div>
          <strong>{user?.name ?? "Farm Manager"}</strong>
          <span>{user?.email ?? "Signed in"}</span>
        </div>
        <Button variant="logout" type="button" onClick={logout} title={t("signOut")}>
          <FiLogOut aria-hidden="true" />
          <span>{t("signOut")}</span>
        </Button>
      </div>
    </aside>
  );
}
