import { NextResponse } from "next/server";
import { requireSuperAdmin } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const [recentUsers, recentOrganizations, recentTasks, recentActivities] = await Promise.all([
      prisma.user.findMany({
        where: { role: { not: "SUPER_ADMIN" } },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          organization: { select: { name: true } },
        },
      }),
      prisma.organization.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          name: true,
          plan: true,
          status: true,
          createdAt: true,
          _count: { select: { users: true, farms: true } },
        },
      }),
      prisma.task.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          createdAt: true,
          assignedTo: { select: { name: true, email: true } },
        },
      }),
      prisma.activity.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          type: true,
          status: true,
          createdAt: true,
          field: { select: { name: true, farm: { select: { name: true } } } },
        },
      }),
    ]);

    return NextResponse.json({
      recentUsers,
      recentOrganizations,
      recentTasks,
      recentActivities,
    });
  } catch (error) {
    console.error("[admin activity]", error);
    return NextResponse.json({ error: "Unable to fetch platform activity." }, { status: 500 });
  }
}
