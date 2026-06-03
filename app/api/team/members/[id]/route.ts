import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { requirePermission } from "../../../../../lib/api-auth";
import { prisma } from "../../../../../lib/prisma";
import { formatRole } from "../../../../../lib/permissions";
import { canAssignRole, isValidWorkforceRole } from "../../../../../lib/team";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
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
    const body = (await request.json()) as { role?: string };
    const roleInput = body.role?.trim();

    if (!roleInput || !isValidWorkforceRole(roleInput)) {
      return NextResponse.json({ error: "A valid role is required." }, { status: 400 });
    }

    const newRole = roleInput as UserRole;
    if (!canAssignRole(session.user.role as UserRole, newRole)) {
      return NextResponse.json({ error: "You cannot assign this role." }, { status: 403 });
    }

    const member = await prisma.user.findFirst({
      where: {
        id: params.id,
        organizationId,
      },
    });

    if (!member) {
      return NextResponse.json({ error: "Team member not found." }, { status: 404 });
    }

    if (member.id === session.user.id && newRole !== UserRole.ADMIN) {
      const adminCount = await prisma.user.count({
        where: {
          organizationId,
          role: UserRole.ADMIN,
        },
      });

      if (adminCount <= 1) {
        return NextResponse.json(
          { error: "You are the only administrator. Assign another admin before changing your role." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id: member.id },
      data: { role: newRole },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({
      member: {
        ...updated,
        roleLabel: formatRole(updated.role),
        status: "Active",
      },
      message: `Updated ${updated.name} to ${formatRole(updated.role)}.`,
    });
  } catch {
    return NextResponse.json({ error: "Unable to update role." }, { status: 500 });
  }
}
