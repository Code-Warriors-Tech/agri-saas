import { FREE_PLAN_MAX_USERS } from "../../../lib/invitations";
import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { isSelfServicePlan } from "../../../lib/security";
import { prisma } from "../../../lib/prisma";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const subscriptions = await prisma.subscription.findMany({
      where: { userId: auth.user!.id, status: "active" },
      orderBy: { createdAt: "desc" },
      take: 1,
    });

    const subscription = subscriptions[0] ?? null;
    const orgPlan =
      auth.user!.organizationId != null
        ? (
            await prisma.organization.findUnique({
              where: { id: auth.user!.organizationId },
              select: { plan: true },
            })
          )?.plan ?? "free"
        : subscription?.plan ?? "free";

    return NextResponse.json({
      subscription,
      effectivePlan: orgPlan,
      billingEnabled: false,
    });
  } catch {
    return NextResponse.json({ error: "Unable to fetch subscription." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission("canManageSubscription");
    if (auth.error) {
      return auth.error;
    }

    const body = (await request.json()) as { plan?: string };
    const plan = body.plan?.trim().toLowerCase();

    if (!plan) {
      return NextResponse.json({ error: "Plan is required." }, { status: 400 });
    }

    if (!isSelfServicePlan(plan)) {
      return NextResponse.json(
        {
          error:
            "Paid plans are not available for self-service checkout yet. Contact support to upgrade to Pro or Enterprise.",
        },
        { status: 402 }
      );
    }

    await prisma.subscription.updateMany({
      where: { userId: auth.user!.id, status: "active" },
      data: { status: "cancelled" },
    });

    const subscription = await prisma.subscription.create({
      data: {
        plan: "free",
        status: "active",
        userId: auth.user!.id,
        organizationId: auth.user!.organizationId,
      },
    });

    if (auth.user!.organizationId) {
      await prisma.organization.update({
        where: { id: auth.user!.organizationId },
        data: {
          plan: "free",
          maxUsers: FREE_PLAN_MAX_USERS,
          maxFarms: 3,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Workspace is on the Free plan.",
      subscription: {
        id: subscription.id,
        plan: subscription.plan,
        status: subscription.status,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to update subscription." },
      { status: 500 }
    );
  }
}
