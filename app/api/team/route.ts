import { NextResponse } from "next/server";
import { requirePermission } from "../../../lib/api-auth";
import { ensureFreePlanSeatLimit } from "../../../lib/invitations";
import { prisma } from "../../../lib/prisma";
import { formatRole } from "../../../lib/permissions";

export async function GET() {
  const auth = await requirePermission("canManageUsers");
  if (auth.error) {
    return auth.error;
  }

  const session = { user: auth.user! };
  const organizationId = session.user.organizationId;

  if (!organizationId) {
    return NextResponse.json({ error: "Organization required." }, { status: 400 });
  }

  try {
    const [organization, members, invitations] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: { id: true, name: true, maxUsers: true, plan: true },
      }),
      prisma.user.findMany({
        where: { organizationId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          image: true,
        },
        orderBy: [{ role: "asc" }, { name: "asc" }],
      }),
      prisma.organizationInvitation.findMany({
        where: { organizationId, status: "pending" },
        select: {
          id: true,
          email: true,
          role: true,
          expiresAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    if (!organization) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    const maxUsers = await ensureFreePlanSeatLimit(organization);

    return NextResponse.json({
      organization: { ...organization, maxUsers },
      members: members.map((member) => ({
        id: member.id,
        name: member.name,
        email: member.email,
        role: member.role,
        roleLabel: formatRole(member.role),
        status: "Active",
        isCurrentUser: member.id === session.user.id,
      })),
      invitations: invitations.map((invite) => ({
        id: invite.id,
        email: invite.email,
        role: invite.role,
        roleLabel: formatRole(invite.role),
        expiresAt: invite.expiresAt.toISOString(),
        status: "Pending",
      })),
    });
  } catch {
    return NextResponse.json({ error: "Unable to load team." }, { status: 500 });
  }
}
