import { NextResponse } from "next/server";
import { requirePermission } from "../../../../../lib/api-auth";
import { prisma } from "../../../../../lib/prisma";

type RouteContext = { params: { id: string } };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const auth = await requirePermission("canManageUsers");
  if (auth.error) {
    return auth.error;
  }
  const session = { user: auth.user! };

  if (!session.user.organizationId) {
    return NextResponse.json({ error: "Organization required." }, { status: 400 });
  }

  const organizationId = session.user.organizationId;

  try {
    const invitation = await prisma.organizationInvitation.findFirst({
      where: {
        id: params.id,
        organizationId,
        status: "pending",
      },
    });

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    }

    await prisma.organizationInvitation.update({
      where: { id: invitation.id },
      data: { status: "cancelled" },
    });

    return NextResponse.json({ message: `Cancelled invitation for ${invitation.email}.` });
  } catch {
    return NextResponse.json({ error: "Unable to cancel invitation." }, { status: 500 });
  }
}
