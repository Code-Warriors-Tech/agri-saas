import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { mapCrop } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser, farmWhereForUser } from "../../../lib/scope";
import { isSuperAdmin } from "../../../lib/super-admin";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }
  const user = auth.user!;

  try {
    const farmWhere = farmWhereForUser(user);
    const ids = await farmIdsForUser(prisma, user);

    const [
      farms,
      fieldCount,
      cropCycles,
      pendingTasks,
      teamCount,
      latestWeather,
      tasksDue,
      recentActivities,
      harvestLogs,
      crops,
      livestockRows,
      cropCount,
      inventoryCount,
      taskCount,
    ] = await Promise.all([
      prisma.farm.count({ where: farmWhere }),
      prisma.field.count({ where: { farmId: { in: ids } } }),
      prisma.cropCycle.count({
        where: { field: { farmId: { in: ids } }, status: "active" },
      }),
      prisma.task.count({
        where: {
          status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
          OR: [{ farmId: { in: ids } }, { assignedToId: user.id }, { createdById: user.id }],
        },
      }),
      user.organizationId
        ? prisma.user.count({ where: { organizationId: user.organizationId } })
        : isSuperAdmin(user.role)
          ? prisma.user.count()
          : Promise.resolve(1),
      prisma.weatherLog.findFirst({
        where: { farmId: { in: ids } },
        orderBy: { recordedAt: "desc" },
        include: { farm: { select: { name: true, region: true } } },
      }),
      prisma.task.findMany({
        where: {
          farmId: { in: ids },
          status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
        },
        orderBy: { dueDate: "asc" },
        take: 5,
        include: { assignedTo: { select: { name: true } } },
      }),
      prisma.activity.findMany({
        where: { field: { farmId: { in: ids } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.harvestLog.findMany({
        where: { cropCycle: { field: { farmId: { in: ids } } } },
        orderBy: { harvestDate: "desc" },
        take: 12,
        include: { cropCycle: { include: { crop: true } } },
      }),
      prisma.crop.findMany({
        where: { farmCrops: { some: { id: { in: ids } } } },
        include: {
          farmCrops: true,
          cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
        },
        take: 6,
      }),
      prisma.livestock.findMany({
        where: { farmId: { in: ids } },
        select: { headCount: true, healthStatus: true, status: true },
      }),
      prisma.crop.count({ where: { farmCrops: { some: { id: { in: ids } } } } }),
      prisma.inventory.count({ where: { farmId: { in: ids } } }),
      prisma.task.count({
        where: {
          OR: [{ farmId: { in: ids } }, { assignedToId: user.id }, { createdById: user.id }],
        },
      }),
    ]);

    const totalLivestockHeads = livestockRows.reduce((sum, row) => sum + row.headCount, 0);
    const livestockNeedingCare = livestockRows.filter(
      (row) =>
        row.healthStatus === "CRITICAL" ||
        row.healthStatus === "TREATMENT" ||
        row.status === "QUARANTINE"
    ).length;

    const lowStockItems = await prisma.inventory.findMany({
      where: {
        farmId: { in: ids },
        minQuantity: { not: null },
      },
      take: 20,
      include: { farm: { select: { name: true } } },
    });
    const inventoryAlerts = lowStockItems
      .filter((item) => item.minQuantity != null && item.quantity <= item.minQuantity)
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        item: item.name,
        level: `${item.quantity} ${item.unit}`,
        threshold: `${item.minQuantity} ${item.unit}`,
        status: "critical" as const,
      }));

    const estimatedYield = await prisma.cropCycle.aggregate({
      where: { field: { farmId: { in: ids } }, status: "active" },
      _sum: { estimatedYield: true },
    });

    const cropStatus = crops.map((crop) => {
      const mapped = mapCrop(crop);
      const cycle = crop.cropCycles?.[0];
      const progress =
        cycle?.growthStage === "HARVEST_READY" || cycle?.growthStage === "HARVESTED"
          ? 100
          : cycle?.growthStage === "FLOWERING" || cycle?.growthStage === "FRUITING"
            ? 75
            : cycle?.growthStage === "VEGETATIVE"
              ? 50
              : 25;
      return {
        id: crop.id,
        name: mapped.name,
        field: mapped.farm,
        progress,
        status: mapped.health === "At risk" ? "attention" : "healthy",
        stage: mapped.growthStage,
      };
    });

    const yieldBySeason = new Map<string, number>();
    for (const log of harvestLogs) {
      const season = new Date(log.harvestDate).getFullYear().toString();
      yieldBySeason.set(season, (yieldBySeason.get(season) ?? 0) + log.quantity);
    }
    const yieldTrends = [...yieldBySeason.entries()].map(([season, yieldTons]) => ({
      season,
      yield: Math.round(yieldTons * 10) / 10,
    }));

    const subscription = await prisma.subscription.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      stats: {
        totalFarms: farms,
        plantedFields: fieldCount,
        estimatedYield: Math.round(estimatedYield._sum.estimatedYield ?? 0),
        pendingTasks,
        lowInventoryItems: inventoryAlerts.length,
        teamMembers: teamCount,
        totalLivestockHeads,
        livestockNeedingCare,
        cropCount,
        inventoryCount,
        taskCount,
      },
      revenue: {
        total: 0,
        cropSales: 0,
        grants: 0,
        other: 0,
        seasonTarget: 0,
        change: "Add harvest logs to track revenue",
        plan: subscription?.plan ?? "free",
      },
      weather: latestWeather
        ? {
            temperature: latestWeather.temperature ?? 0,
            conditions: latestWeather.conditions ?? "—",
            humidity: latestWeather.humidity ?? 0,
            windSpeed: latestWeather.windSpeed ?? 0,
            location: latestWeather.farm
              ? `${latestWeather.farm.name}, ${latestWeather.farm.region}`
              : "—",
          }
        : null,
      cropStatus,
      inventoryAlerts,
      upcomingTasks: tasksDue.map((task) => ({
        id: task.id,
        title: task.title,
        assignee: task.assignedTo?.name ?? "Unassigned",
        due: task.dueDate
          ? new Date(task.dueDate).toLocaleDateString("en-NG", { month: "short", day: "numeric" })
          : "—",
        priority: task.priority.toLowerCase(),
      })),
      recentActivities: recentActivities.map((activity) => ({
        id: activity.id,
        action: activity.title,
        user: "Team",
        time: new Date(activity.createdAt).toLocaleString("en-NG"),
        type: activity.type,
      })),
      yieldTrends,
    });
  } catch (error) {
    console.error("[dashboard]", error);
    return NextResponse.json({ error: "Unable to load dashboard." }, { status: 500 });
  }
}
