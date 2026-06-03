"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { 
  FiBarChart2, 
  FiChevronLeft, 
  FiChevronRight, 
  FiGrid, 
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
  FiDollarSign
} from "react-icons/fi";
import { canAccess } from "../lib/permissions";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: FiHome, description: "Overview", permission: undefined },
  { label: "Farms", href: "/farms", icon: FiMap, description: "Farm management", permission: "canManageFarms" as const },
  { label: "Crops", href: "/crops", icon: FiGrid, description: "Crop tracking", permission: "canManageCrops" as const },
  { label: "Tasks", href: "/tasks", icon: FiCheckSquare, description: "Task management", permission: "canManageTasks" as const },
  { label: "Inventory", href: "/inventory", icon: FiPackage, description: "Resources", permission: "canManageInventory" as const },
  { label: "Equipment", href: "/equipment", icon: FiTool, description: "Machinery", permission: "canManageInventory" as const },
  { label: "Analytics", href: "/analytics", icon: FiBarChart2, description: "Reports", permission: "canViewAnalytics" as const },
  { label: "Team", href: "/team", icon: FiUsers, description: "Workforce", permission: "canManageUsers" as const },
  { label: "Subscription", href: "/subscription", icon: FiDollarSign, description: "Billing", permission: "canManageSubscription" as const },
  { label: "Settings", href: "/settings", icon: FiSettings, description: "Account", permission: undefined },
];

export function Sidebar() {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside className={`sidebar${isCollapsed ? " collapsed" : ""}`}>
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden="true">
            RP
          </div>
          <div className="sidebar-brand-copy">
            <div className="sidebar-title">Rampart Power</div>
            <div className="sidebar-subtitle">Nigeria · Farm SaaS</div>
          </div>
        </div>

        <Button
          variant="sidebar"
          type="button"
          onClick={() => setIsCollapsed((current) => !current)}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <FiChevronRight aria-hidden="true" /> : <FiChevronLeft aria-hidden="true" />}
        </Button>
      </div>

      <nav className="sidebar-nav" aria-label="Primary navigation">
        <div className="nav-heading">Main Menu</div>
        <ul className="nav-list">
          {navItems
            .filter((item) => item.permission === undefined || canAccess(user?.role, item.permission))
            .map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  className={`nav-link${isActive ? " active" : ""}`}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  title={isCollapsed ? `${item.label} - ${item.description}` : undefined}
                >
                  <span className="nav-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="nav-copy">
                    <span className="nav-label">{item.label}</span>
                    <span className="nav-description">{item.description}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Notifications section */}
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
          <span className="nav-badge" aria-label="3 unread notifications">
            3
          </span>
        </Link>
      </div>

      <div className="sidebar-support">
        <FiHelpCircle className="sidebar-support-icon" aria-hidden="true" />
        <div>
          <strong>{user?.name ?? "Farm Manager"}</strong>
          <span>{user?.email ?? "Signed in"}</span>
        </div>
        <Button variant="logout" type="button" onClick={logout} title="Sign out">
          <FiLogOut aria-hidden="true" />
          <span>Sign out</span>
        </Button>
      </div>
    </aside>
  );
}
