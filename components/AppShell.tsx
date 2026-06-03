"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { canAccessRoute, getDefaultRouteForRole } from "../lib/permissions";
import { AuthProvider, useAuth } from "./AuthProvider";
import { AccessDenied } from "./AccessDenied";
import { CustomerAssistant } from "./CustomerAssistant";
import { Sidebar } from "./Sidebar";

const authRoutes = ["/login", "/signup", "/forgot-password"];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AppShellContent>{children}</AppShellContent>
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
      <main className="auth-page">
        <div className="auth-loading">Loading workspace...</div>
      </main>
    );
  }

  if (isAuthRoute) {
    return <main className="auth-page">{children}</main>;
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
