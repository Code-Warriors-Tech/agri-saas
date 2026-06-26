import { NextResponse } from "next/server";
import { requirePermission } from "../../../lib/api-auth";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser, farmWhereForUser } from "../../../lib/scope";
import { isFreeSubscriptionPlan } from "../../../lib/subscription-plans";
import type { CropAreaPoint, YieldTrendPoint } from "../../../lib/types";

export async function GET() {
  const auth = await requirePermission("canViewAnalytics");
  if (auth.error) {
    return auth.error;
  }

  const user = auth.user!;
  const plan = user.organization?.plan ?? "free";
  if (isFreeSubscriptionPlan(plan)) {
    return NextResponse.json(
      { error: "Analytics requires a Pro or Enterprise plan." },
      { status: 403 },
    );
  }

  try {
    const farmIds = await farmIdsForUser(prisma, user);

    const [farmCount, cropCount, harvestLogs, cycles] = await Promise.all([
      prisma.farm.count({ where: farmWhereForUser(user) }),
      prisma.crop.count({
        where: { farmCrops: { some: { id: { in: farmIds } } } },
      }),
      prisma.harvestLog.findMany({
        where: { cropCycle: { field: { farmId: { in: farmIds } } } },
        orderBy: { harvestDate: "asc" },
        take: 24,
      }),
      prisma.cropCycle.findMany({
        where: { field: { farmId: { in: farmIds } }, status: "active" },
        include: { crop: true, field: true },
      }),
    ]);

    const yieldMap = new Map<string, number>();
    for (const log of harvestLogs) {
      const key = new Date(log.harvestDate).getFullYear().toString();
      yieldMap.set(key, (yieldMap.get(key) ?? 0) + log.quantity);
    }
    const yieldTrends: YieldTrendPoint[] = [...yieldMap.entries()].map(([season, total]) => ({
      season,
      yield: Math.round(total * 10) / 10,
    }));

    const areaMap = new Map<string, number>();
    for (const cycle of cycles) {
      const name = cycle.crop.name;
      const hectares = cycle.field?.area ?? 0;
      areaMap.set(name, (areaMap.get(name) ?? 0) + hectares);
    }
    const cropAreas: CropAreaPoint[] = [...areaMap.entries()].map(([crop, hectares]) => ({
      crop,
      hectares: Math.round(hectares * 10) / 10,
    }));

    const estimatedTotal = cycles.reduce((sum, c) => sum + (c.estimatedYield ?? 0), 0);

    return NextResponse.json({
      stats: [
        { label: "Farms", value: farmCount },
        { label: "Crops", value: cropCount },
        { label: "Active cycles", value: cycles.length },
        { label: "Est. yield (tons)", value: Math.round(estimatedTotal) },
      ],
      yieldTrends,
      cropAreas,
    });
  } catch (error) {
    console.error("[analytics]", error);
    return NextResponse.json({ error: "Unable to load analytics." }, { status: 500 });
  }
}
