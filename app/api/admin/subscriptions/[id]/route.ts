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

const VALID_STATUSES = new Set(["active", "cancelled", "past_due"]);

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;
    const body = (await request.json()) as {
      plan?: string;
      status?: string;
    };

    const existing = await prisma.subscription.findUnique({
      where: { id },
      include: { organization: { select: { id: true, name: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    }

    const plan = body.plan?.trim().toLowerCase();
    const status = body.status?.trim().toLowerCase();

    if (plan && !PLAN_LIMITS[plan]) {
      return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
    }

    if (status && !VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    if (!plan && !status) {
      return NextResponse.json({ error: "No updates provided." }, { status: 400 });
    }

    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        plan: plan || undefined,
        status: status || undefined,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true, plan: true } },
      },
    });

    if (existing.organizationId && plan) {
      const limits = PLAN_LIMITS[plan];
      await prisma.organization.update({
        where: { id: existing.organizationId },
        data: {
          plan,
          maxUsers: limits.maxUsers,
          maxFarms: limits.maxFarms,
        },
      });
    }

    await logSuperAdminAction({
      superAdminId: auth.user!.id,
      title: "Subscription updated",
      message: `Updated subscription for ${updated.user.email}.`,
      metadata: {
        subscriptionId: id,
        plan: updated.plan,
        status: updated.status,
        organizationId: existing.organizationId,
      },
    });

    return NextResponse.json({
      subscription: updated,
      message: `Updated subscription for ${updated.user.email}.`,
    });
  } catch (error) {
    console.error("[admin subscriptions PATCH]", error);
    return NextResponse.json({ error: "Unable to update subscription." }, { status: 500 });
  }
}
