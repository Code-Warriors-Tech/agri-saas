import { LivestockHealth, LivestockSpecies, LivestockStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import {
  isValidLivestockHealth,
  isValidLivestockSpecies,
  isValidLivestockStatus,
  parseOptionalDate,
} from "../../../lib/livestock";
import { mapLivestock } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);
    const farmId = searchParams.get("farmId");
    const farmIds = await farmIdsForUser(prisma, auth.user!);

    if (farmIds.length === 0) {
      return NextResponse.json({ livestock: [], summary: { totalHeadCount: 0, needsAttention: 0 } });
    }

    if (farmId && !farmIds.includes(farmId)) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const livestock = await prisma.livestock.findMany({
      where: {
        farmId: farmId ? farmId : { in: farmIds },
      },
      include: { farm: { select: { name: true } } },
      orderBy: [{ updatedAt: "desc" }],
    });

    const totalHeadCount = livestock.reduce((sum, item) => sum + item.headCount, 0);
    const needsAttention = livestock.filter(
      (item) =>
        item.healthStatus === "CRITICAL" ||
        item.healthStatus === "TREATMENT" ||
        item.status === "QUARANTINE"
    ).length;

    return NextResponse.json({
      livestock: livestock.map(mapLivestock),
      summary: { totalHeadCount, needsAttention },
    });
  } catch (error) {
    console.error("[livestock GET]", error);
    return NextResponse.json({ error: "Unable to fetch livestock." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission("canManageLivestock");
    if (auth.error) {
      return auth.error;
    }

    const user = auth.user!;
    if (!user.organizationId) {
      return NextResponse.json({ error: "Organization required." }, { status: 400 });
    }

    const body = (await request.json()) as {
      label?: string;
      species?: string;
      breed?: string;
      tagId?: string;
      headCount?: number;
      sex?: string;
      status?: string;
      healthStatus?: string;
      penLocation?: string;
      birthDate?: string;
      acquiredDate?: string;
      weightKg?: number;
      notes?: string;
      farmId?: string;
    };

    const label = body.label?.trim();
    const farmId = body.farmId?.trim();
    const species = body.species?.trim();
    const status = body.status?.trim() || "ACTIVE";
    const healthStatus = body.healthStatus?.trim() || "HEALTHY";
    const headCount = body.headCount != null ? Math.max(1, Math.floor(body.headCount)) : 1;

    if (!label || !farmId || !species || !isValidLivestockSpecies(species)) {
      return NextResponse.json(
        { error: "Label, farm, and a valid species are required." },
        { status: 400 }
      );
    }

    if (!isValidLivestockStatus(status) || !isValidLivestockHealth(healthStatus)) {
      return NextResponse.json({ error: "Invalid status or health value." }, { status: 400 });
    }

    const farmIds = await farmIdsForUser(prisma, user);
    if (!farmIds.includes(farmId)) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const created = await prisma.livestock.create({
      data: {
        label,
        species: species as LivestockSpecies,
        breed: body.breed?.trim() || null,
        tagId: body.tagId?.trim() || null,
        headCount,
        sex: body.sex?.trim() || null,
        status: status as LivestockStatus,
        healthStatus: healthStatus as LivestockHealth,
        penLocation: body.penLocation?.trim() || null,
        birthDate: parseOptionalDate(body.birthDate),
        acquiredDate: parseOptionalDate(body.acquiredDate),
        weightKg: body.weightKg != null && body.weightKg > 0 ? body.weightKg : null,
        notes: body.notes?.trim() || null,
        farmId,
        organizationId: user.organizationId,
      },
      include: { farm: { select: { name: true } } },
    });

    return NextResponse.json({ livestock: mapLivestock(created) }, { status: 201 });
  } catch (error) {
    console.error("[livestock POST]", error);
    return NextResponse.json({ error: "Unable to register livestock." }, { status: 500 });
  }
}
