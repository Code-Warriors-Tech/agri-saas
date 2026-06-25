import { NextResponse } from "next/server";
import { formatRole } from "../../../../lib/permissions";
import { isInvitationExpired } from "../../../../lib/invitations";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { prisma } from "../../../../lib/prisma";
import { maskEmail } from "../../../../lib/security";

type RouteContext = { params: { token: string } };

export async function GET(request: Request, { params }: RouteContext) {
  const rateLimited = enforceRateLimit(request, "invitation-preview", 30, 60 * 60 * 1000);
  if (rateLimited) {
    return rateLimited;
  }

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
      maskedEmail: maskEmail(invitation.email),
      role: invitation.role,
      roleLabel: formatRole(invitation.role),
      organizationName: invitation.organization.name,
      expiresAt: invitation.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("[invitations GET]", error);
    return NextResponse.json({ error: "Unable to load invitation." }, { status: 500 });
  }
}
