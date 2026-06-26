import { prisma } from "./prisma";
import { buildAppUrl, sendRequiredEmail } from "./email";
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

export function buildTeamInviteEmail(input: {
  email: string;
  organizationName: string;
  roleLabel: string;
  token: string;
  request?: Request;
}) {
  const inviteUrl = buildInviteUrl(input.token, input.request);

  return {
    subject: `You're invited to join ${input.organizationName} on AgriSaaS`,
    html: `<p>You have been invited to join <strong>${input.organizationName}</strong> on AgriSaaS as ${input.roleLabel}.</p><p><a href="${inviteUrl}">Accept invitation</a></p><p>This link expires in 7 days. Sign up with this email address (${input.email}).</p>`,
    text: `You have been invited to join ${input.organizationName} on AgriSaaS as ${input.roleLabel}. Accept the invitation: ${inviteUrl}. This link expires in 7 days. Sign up with ${input.email}.`,
  };
}

export async function sendTeamInviteEmail(
  input: {
    email: string;
    organizationName: string;
    roleLabel: string;
    token: string;
    request?: Request;
  },
) {
  const emailContent = buildTeamInviteEmail(input);
  await sendRequiredEmail({
    to: input.email,
    ...emailContent,
  });
}

export function isInvitationExpired(expiresAt: Date) {
  return expiresAt < new Date();
}
