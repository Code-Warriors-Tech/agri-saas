import { prisma } from "./prisma";
import { buildAppUrl } from "./email";
import { FREE_PLAN_MAX_USERS } from "./subscription-plans";

export { FREE_PLAN_MAX_USERS };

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

export function buildInviteUrl(token: string, request?: Request) {
  return buildAppUrl(`/signup?invite=${encodeURIComponent(token)}`, request);
}

export function isInvitationExpired(expiresAt: Date) {
  return expiresAt < new Date();
}
