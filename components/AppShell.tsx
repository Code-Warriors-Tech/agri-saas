"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { canAccessRoute, getDefaultRouteForRole } from "../lib/permissions";
import { AuthProvider, useAuth } from "./AuthProvider";
import { AccessDenied } from "./AccessDenied";
import { CustomerAssistant } from "./CustomerAssistant";
import { LanguageProvider } from "./LanguageSelector";
import { Sidebar } from "./Sidebar";

const authRoutes = ["/login", "/signup", "/forgot-password", "/reset-password", "/verify-email"];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppShellContent>{children}</AppShellContent>
      </LanguageProvider>
    </AuthProvider>
  );
}

function AppShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isReady, user } = useAuth();
  const isAuthRoute = authRoutes.some((route) => pathname === route);
  const routeAllowed = canAccessRoute(pathname, user?.role);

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
          Loading workspace…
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
        <main className="content">
          {routeAllowed ? children : <AccessDenied role={user?.role} />}
        </main>
      </div>
      <CustomerAssistant />
    </>
  );
}
