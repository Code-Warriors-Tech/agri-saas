import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { inviteUserToOrganization } from "../../../../lib/auth";
import { requirePermission } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";
import { canAssignRole, isValidWorkforceRole } from "../../../../lib/team";

export async function POST(request: Request) {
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
    if (!canAssignRole(session.user.role as UserRole, role)) {
      return NextResponse.json({ error: "You cannot assign this role." }, { status: 403 });
    }

    const organization = await prisma.organization.findUnique({
      where: { id: session.user.organizationId },
      include: { _count: { select: { users: true } } },
    });

    if (!organization) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    const pendingInvites = await prisma.organizationInvitation.count({
      where: { organizationId: organization.id, status: "pending" },
    });

    if (organization._count.users + pendingInvites >= organization.maxUsers) {
      return NextResponse.json(
        { error: `User limit reached (${organization.maxUsers}). Upgrade your plan to add more team members.` },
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

    return NextResponse.json(
      {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt.toISOString(),
        },
        message: `Invitation sent to ${email} as ${role.replace("_", " ").toLowerCase()}.`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Unable to send invitation." }, { status: 500 });
  }
}
