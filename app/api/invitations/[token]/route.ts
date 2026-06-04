import { NextResponse } from "next/server";
import { formatInviteRole, isInvitationExpired } from "../../../../lib/invitations";
import { prisma } from "../../../../lib/prisma";

type RouteContext = { params: { token: string } };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token: params.token },
      include: {
        organization: { select: { name: true } },
      },
    });

    if (!invitation || invitation.status !== "pending") {
      return NextResponse.json({ error: "Invitation not found or already used." }, { status: 404 });
    }

    if (isInvitationExpired(invitation.expiresAt)) {
      return NextResponse.json({ error: "This invitation has expired." }, { status: 410 });
    }

    return NextResponse.json({
      email: invitation.email,
      role: invitation.role,
      roleLabel: formatInviteRole(invitation.role),
      organizationName: invitation.organization.name,
      expiresAt: invitation.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("[invitations GET]", error);
    return NextResponse.json({ error: "Unable to load invitation." }, { status: 500 });
  }
}
