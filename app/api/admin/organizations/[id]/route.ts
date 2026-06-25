import { NextResponse } from "next/server";
import { logSuperAdminAction } from "../../../../../lib/admin-audit";
import { requireSuperAdmin } from "../../../../../lib/api-auth";
import { prisma } from "../../../../../lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const PLAN_LIMITS: Record<string, { maxUsers: number; maxFarms: number }> = {
  free: { maxUsers: 10, maxFarms: 3 },
  pro: { maxUsers: 10, maxFarms: 5 },
  enterprise: { maxUsers: 50, maxFarms: 20 },
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;

    const organization = await prisma.organization.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true, farms: true, crops: true } },
        users: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            emailVerified: true,
            createdAt: true,
          },
        },
        farms: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { id: true, name: true, region: true, createdAt: true },
        },
        subscriptions: {
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!organization) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    return NextResponse.json({ organization });
  } catch (error) {
    console.error("[admin organizations GET id]", error);
    return NextResponse.json({ error: "Unable to fetch organization." }, { status: 500 });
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
      name?: string;
      plan?: string;
      status?: string;
      maxUsers?: number;
      maxFarms?: number;
    };

    const existing = await prisma.organization.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    const plan = body.plan?.trim().toLowerCase();
    const limits = plan ? PLAN_LIMITS[plan] : undefined;

    const updated = await prisma.organization.update({
      where: { id },
      data: {
        name: body.name?.trim() || undefined,
        plan: plan || undefined,
        status: body.status?.trim() || undefined,
        maxUsers: body.maxUsers ?? limits?.maxUsers,
        maxFarms: body.maxFarms ?? limits?.maxFarms,
      },
      include: {
        _count: { select: { users: true, farms: true } },
      },
    });

    await logSuperAdminAction({
      superAdminId: auth.user!.id,
      title: "Organization updated",
      message: `Updated ${updated.name}.`,
      metadata: { organizationId: id, plan: updated.plan, status: updated.status },
    });

    return NextResponse.json({
      organization: updated,
      message: `Updated ${updated.name}.`,
    });
  } catch (error) {
    console.error("[admin organizations PATCH]", error);
    return NextResponse.json({ error: "Unable to update organization." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;

    const existing = await prisma.organization.findUnique({
      where: { id },
      include: { _count: { select: { users: true, farms: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    if (existing._count.users > 0 || existing._count.farms > 0) {
      return NextResponse.json(
        {
          error: "Remove or reassign users and farms before deleting an organization.",
        },
        { status: 400 },
      );
    }

    await prisma.organization.delete({ where: { id } });

    await logSuperAdminAction({
      superAdminId: auth.user!.id,
      title: "Organization deleted",
      message: `Deleted ${existing.name}.`,
      metadata: { organizationId: id },
    });

    return NextResponse.json({
      success: true,
      message: `Deleted ${existing.name}.`,
    });
  } catch (error) {
    console.error("[admin organizations DELETE]", error);
    return NextResponse.json({ error: "Unable to delete organization." }, { status: 500 });
  }
}
