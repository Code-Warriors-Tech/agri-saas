"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { canAccessRoute, getDefaultRouteForRole } from "../lib/permissions";
import { AuthProvider, useAuth } from "./AuthProvider";
import { AccessDenied } from "./AccessDenied";
import { CustomerAssistant } from "./CustomerAssistant";
import { InAppNotificationBell } from "./InAppNotificationBell";
import { LanguageProvider, useLanguage } from "./LanguageSelector";
import { NotificationProvider } from "./NotificationProvider";
import { Sidebar } from "./Sidebar";
import { SuspendedOrgBanner } from "./SuspendedOrgBanner";

const authRoutes = ["/login", "/signup", "/forgot-password", "/reset-password", "/verify-email"];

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
  const { isAuthenticated, isReady, user } = useAuth();
  const { t } = useLanguage();
  const isAuthRoute = authRoutes.some((route) => pathname === route);
  const routeAllowed = canAccessRoute(pathname, user?.role, user?.organization?.plan);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    if (!isAuthenticated && !isAuthRoute) {
      router.replace("/login");
      return;
    }

    if (isAuthenticated && isAuthRoute) {
      router.replace(getDefaultRouteForRole(user?.role));
    }
  }, [isAuthenticated, isAuthRoute, isReady, router, user?.role]);

  if (!isReady || (!isAuthenticated && !isAuthRoute)) {
    return (
      <div className="auth-shell auth-shell-loading">
        <div className="auth-status" role="status">
          <span className="auth-spinner" aria-hidden="true" />
          {t("shell.loadingWorkspace")}
        </div>
      </div>
    );
  }

  if (isAuthRoute) {
    return children;
  }

  return (
    <>
      <div className="app-shell">
        <Sidebar />
        <div className="app-main">
          <header className="app-top-bar">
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
