import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { logSuperAdminAction } from "../../../../../lib/admin-audit";
import { requireSuperAdmin } from "../../../../../lib/api-auth";
import { formatRole } from "../../../../../lib/permissions";
import { prisma } from "../../../../../lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const ASSIGNABLE_ROLES = new Set<string>([
  UserRole.SUPER_ADMIN,
  UserRole.ADMIN,
  UserRole.FARM_MANAGER,
  UserRole.STAFF,
  UserRole.VIEWER,
]);

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        image: true,
        organization: {
          select: { id: true, name: true, plan: true, status: true, slug: true },
        },
        subscriptions: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            plan: true,
            status: true,
            amount: true,
            currency: true,
            currentPeriodEnd: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      user: { ...user, roleLabel: formatRole(user.role) },
    });
  } catch (error) {
    console.error("[admin users GET id]", error);
    return NextResponse.json({ error: "Unable to fetch user." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;
    const body = (await request.json()) as {
      role?: string;
      organizationId?: string | null;
      name?: string;
    };

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const data: {
      role?: UserRole;
      organizationId?: string | null;
      name?: string;
    } = {};

    if (body.name?.trim()) {
      data.name = body.name.trim();
    }

    if (body.role) {
      const role = body.role.trim().toUpperCase();
      if (!ASSIGNABLE_ROLES.has(role)) {
        return NextResponse.json({ error: "Invalid role." }, { status: 400 });
      }

      if (existing.role === UserRole.SUPER_ADMIN && role !== UserRole.SUPER_ADMIN) {
        const superAdminCount = await prisma.user.count({
          where: { role: UserRole.SUPER_ADMIN },
        });
        if (superAdminCount <= 1) {
          return NextResponse.json(
            { error: "At least one super admin account must remain." },
            { status: 400 },
          );
        }
      }

      data.role = role as UserRole;
    }

    if (body.organizationId !== undefined) {
      if (body.organizationId) {
        const organization = await prisma.organization.findUnique({
          where: { id: body.organizationId },
          select: { id: true },
        });
        if (!organization) {
          return NextResponse.json({ error: "Organization not found." }, { status: 404 });
        }
      }
      data.organizationId = body.organizationId || null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No updates provided." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
        organization: { select: { id: true, name: true, plan: true } },
      },
    });

    await logSuperAdminAction({
      superAdminId: auth.user!.id,
      title: "User updated",
      message: `Updated ${updated.name ?? updated.email}.`,
      metadata: { userId: updated.id, changes: data },
    });

    return NextResponse.json({
      user: { ...updated, roleLabel: formatRole(updated.role) },
      message: `Updated ${updated.name ?? updated.email}.`,
    });
  } catch (error) {
    console.error("[admin users PATCH]", error);
    return NextResponse.json({ error: "Unable to update user." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;

    if (id === auth.user!.id) {
      return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (existing.role === UserRole.SUPER_ADMIN) {
      const superAdminCount = await prisma.user.count({
        where: { role: UserRole.SUPER_ADMIN },
      });
      if (superAdminCount <= 1) {
        return NextResponse.json(
          { error: "At least one super admin account must remain." },
          { status: 400 },
        );
      }
    }

    await prisma.user.delete({ where: { id } });

    await logSuperAdminAction({
      superAdminId: auth.user!.id,
      title: "User deleted",
      message: `Deleted ${existing.name ?? existing.email}.`,
      metadata: { userId: id, email: existing.email },
    });

    return NextResponse.json({
      success: true,
      message: `Deleted ${existing.name ?? existing.email}.`,
    });
  } catch (error) {
    console.error("[admin users DELETE]", error);
    return NextResponse.json({ error: "Unable to delete user." }, { status: 500 });
  }
}
