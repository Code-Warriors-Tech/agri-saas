import { NextResponse } from "next/server";
import { requireSuperAdmin } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const [
      organizationCount,
      farmCount,
      activeSubscriptionCount,
      pendingTaskCount,
      tenantUserCount,
      suspendedOrganizationCount,
      unverifiedUserCount,
    ] = await Promise.all([
      prisma.organization.count(),
      prisma.farm.count(),
      prisma.subscription.count({ where: { status: "active", plan: { not: "free" } } }),
      prisma.task.count({
        where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
      }),
      prisma.user.count({ where: { role: { not: "SUPER_ADMIN" } } }),
      prisma.organization.count({ where: { status: { not: "active" } } }),
      prisma.user.count({
        where: { role: { not: "SUPER_ADMIN" }, emailVerified: null },
      }),
    ]);

    return NextResponse.json({
      stats: {
        organizationCount,
        userCount: tenantUserCount,
        farmCount,
        activeSubscriptionCount,
        pendingTaskCount,
        suspendedOrganizationCount,
        unverifiedUserCount,
      },
    });
  } catch (error) {
    console.error("[admin overview]", error);
    return NextResponse.json({ error: "Unable to load platform overview." }, { status: 500 });
  }
}
