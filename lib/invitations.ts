import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";

export const FREE_PLAN_MAX_USERS = 10;

/** Bump legacy free workspaces that were created with maxUsers: 1. */
export async function ensureFreePlanSeatLimit(organization: {
  id: string;
  plan: string;
  maxUsers: number;
}) {
  if (organization.plan !== "free" || organization.maxUsers >= FREE_PLAN_MAX_USERS) {
    return organization.maxUsers;
  }

  const updated = await prisma.organization.update({
    where: { id: organization.id },
    data: { maxUsers: FREE_PLAN_MAX_USERS },
    select: { maxUsers: true },
  });

  return updated.maxUsers;
}

export function getAppBaseUrl(request?: Request) {
  if (request) {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    if (host) {
      return `${proto}://${host}`;
    }
  }
  return process.env.NEXTAUTH_URL ?? "http://localhost:3000";
}

export function buildInviteUrl(token: string, request?: Request) {
  const base = getAppBaseUrl(request).replace(/\/$/, "");
  return `${base}/signup?invite=${encodeURIComponent(token)}`;
}

export function isInvitationExpired(expiresAt: Date) {
  return expiresAt < new Date();
}

export function formatInviteRole(role: UserRole) {
  const labels: Record<UserRole, string> = {
    ADMIN: "Administrator",
    FARM_MANAGER: "Farm Manager",
    STAFF: "Staff",
    VIEWER: "Viewer",
  };
  return labels[role] ?? role;
}
