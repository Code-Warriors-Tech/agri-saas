import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { inviteUserToOrganization } from "../../../../lib/auth";
import { requirePermission } from "../../../../lib/api-auth";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { buildInviteUrl, ensureFreePlanSeatLimit } from "../../../../lib/invitations";
import { sendRequiredEmail } from "../../../../lib/email";
import { formatRole } from "../../../../lib/permissions";
import { prisma } from "../../../../lib/prisma";
import { canAssignRole, isValidWorkforceRole } from "../../../../lib/team";

export async function POST(request: Request) {
  const rateLimited = enforceRateLimit(request, "team-invite", 20, 60 * 60 * 1000);
  if (rateLimited) {
    return rateLimited;
  }

  const auth = await requirePermission("canManageUsers");
  if (auth.error) {
    return auth.error;
  }
  const session = { user: auth.user! };

  if (!session.user.organizationId) {
    return NextResponse.json({ error: "Organization required." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as { email?: string; role?: string };
    const email = body.email?.trim().toLowerCase();
    const roleInput = body.role?.trim();

    if (!email || !roleInput || !isValidWorkforceRole(roleInput)) {
      return NextResponse.json({ error: "Valid email and role are required." }, { status: 400 });
    }

    const role = roleInput as UserRole;
    if (!canAssignRole(session.user.role, roleInput)) {
      return NextResponse.json({ error: "You cannot assign this role." }, { status: 403 });
    }

    const organization = await prisma.organization.findUnique({
      where: { id: session.user.organizationId },
      include: { _count: { select: { users: true } } },
    });

    if (!organization) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    const maxUsers = await ensureFreePlanSeatLimit(organization);

    const pendingInvites = await prisma.organizationInvitation.count({
      where: { organizationId: organization.id, status: "pending" },
    });

    if (organization._count.users + pendingInvites >= maxUsers) {
      return NextResponse.json(
        { error: `User limit reached (${maxUsers}). Upgrade your plan to add more team members.` },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser?.organizationId === organization.id) {
      return NextResponse.json({ error: "This user is already on your team." }, { status: 400 });
    }

    const existingInvite = await prisma.organizationInvitation.findFirst({
      where: {
        organizationId: organization.id,
        email,
        status: "pending",
      },
    });

    if (existingInvite) {
      return NextResponse.json({ error: "An invitation is already pending for this email." }, { status: 400 });
    }

    const invitation = await inviteUserToOrganization(
      organization.id,
      session.user.id,
      email,
      role
    );

    const inviteUrl = buildInviteUrl(invitation.token, request);
    const roleLabel = formatRole(role);

    try {
      await sendRequiredEmail({
        to: email,
        subject: `You're invited to join ${organization.name} on AgriSaaS`,
        html: `<p>You have been invited to join <strong>${organization.name}</strong> on AgriSaaS as ${roleLabel}.</p><p><a href="${inviteUrl}">Accept invitation</a></p><p>This link expires in 7 days. Sign up with this email address (${email}).</p>`,
        text: `You have been invited to join ${organization.name} on AgriSaaS as ${roleLabel}. Accept the invitation: ${inviteUrl}. This link expires in 7 days. Sign up with ${email}.`,
      });
    } catch (emailError) {
      await prisma.organizationInvitation.delete({ where: { id: invitation.id } });
      console.error("[team invite email]", emailError);
      return NextResponse.json(
        { error: "Unable to send invitation email. Please try again later." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt.toISOString(),
        },
        message: `Invitation email sent to ${email}.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[team invite]", error);
    return NextResponse.json({ error: "Unable to send invitation." }, { status: 500 });
  }
}
