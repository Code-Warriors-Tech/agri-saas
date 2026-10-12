"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { FiLogOut } from "react-icons/fi";
import { canAccessRoute, getDefaultRouteForRole } from "../lib/permissions";
import { AuthProvider, useAuth } from "./AuthProvider";
import { AccessDenied } from "./AccessDenied";
import { Button } from "./Button";
import { CustomerAssistant } from "./CustomerAssistant";
import { InAppNotificationBell } from "./InAppNotificationBell";
import { LanguageProvider, useLanguage } from "./LanguageSelector";
import { NotificationProvider } from "./NotificationProvider";
import { Sidebar } from "./Sidebar";
import { SuspendedOrgBanner } from "./SuspendedOrgBanner";

const publicRoutes = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/offline",
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <LanguageProvider>
        <NotificationProvider>
          <AppShellContent>{children}</AppShellContent>
        </NotificationProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

function AppShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isReady, user, logout } = useAuth();
  const { t } = useLanguage();
  const isPublicRoute = publicRoutes.some((route) => pathname === route);
  const routeAllowed = canAccessRoute(pathname, user?.role, user?.organization?.plan);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    if (!isAuthenticated && !isPublicRoute) {
      router.replace("/login");
      return;
    }

    if (isAuthenticated && isPublicRoute && pathname !== "/offline") {
      router.replace(getDefaultRouteForRole(user?.role));
      return;
    }

    // Super admins who haven't enrolled in MFA are kept on Settings until they do.
    if (isAuthenticated && user?.mfaSetupRequired && pathname !== "/settings") {
      router.replace("/settings");
    }
  }, [
    isAuthenticated,
    isPublicRoute,
    isReady,
    pathname,
    router,
    user?.mfaSetupRequired,
    user?.role,
  ]);

  if (!isReady || (!isAuthenticated && !isPublicRoute)) {
    return (
      <div className="auth-shell auth-shell-loading">
        <div className="auth-status" role="status">
          <span className="auth-spinner" aria-hidden="true" />
          {t("shell.loadingWorkspace")}
        </div>
      </div>
    );
  }

  if (isPublicRoute) {
    return children;
  }

  return (
    <>
      <div className="app-shell">
        <Sidebar />
        <div className="app-main">
          <header className="app-top-bar">
            <Button
              variant="logout"
              type="button"
              className="mobile-logout-btn"
              onClick={logout}
              title={t("signOut")}
              aria-label={t("signOut")}
            >
              <FiLogOut aria-hidden="true" />
              <span>{t("signOut")}</span>
            </Button>
            <InAppNotificationBell />
          </header>
          <SuspendedOrgBanner />
          <main className="content">
            {routeAllowed ? children : <AccessDenied role={user?.role} />}
          </main>
        </div>
      </div>
      <CustomerAssistant />
    </>
  );
}
