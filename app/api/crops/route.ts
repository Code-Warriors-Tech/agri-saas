import { GrowthStage } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { mapCrop } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser, farmWhereForUser } from "../../../lib/scope";

const VALID_STATUSES = new Set(["planned", "active", "completed", "failed"]);

function hasTrackingData(body: {
  growthStage?: string;
  area?: number;
  plantingDate?: string;
  expectedHarvestDate?: string;
  notes?: string;
  status?: string;
}) {
  return Boolean(
    body.growthStage ||
      body.area != null ||
      body.plantingDate ||
      body.expectedHarvestDate ||
      body.notes?.trim() ||
      body.status,
  );
}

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
      return NextResponse.json({ crops: [] });
    }

    if (farmId && !farmIds.includes(farmId)) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const crops = await prisma.crop.findMany({
      where: {
        farmCrops: {
          some: farmId ? { id: farmId } : { id: { in: farmIds } },
        },
      },
      include: {
        farmCrops: true,
        cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ crops: crops.map(mapCrop) });
  } catch (error) {
    console.error("[crops GET]", error);
    return NextResponse.json({ error: "Unable to fetch crops." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission("canRegisterCrops");
    if (auth.error) {
      return auth.error;
    }

    const body = (await request.json()) as {
      name?: string;
      variety?: string;
      category?: string;
      farmId?: string;
      farmIds?: string[];
      growthStage?: string;
      area?: number;
      plantingDate?: string;
      expectedHarvestDate?: string;
      notes?: string;
      status?: string;
    };

    const name = body.name?.trim();
    const farmIdsInput = (body.farmIds?.length ? body.farmIds : body.farmId ? [body.farmId] : [])
      .map((id) => id.trim())
      .filter(Boolean);

    if (!name) {
      return NextResponse.json({ error: "Crop name is required." }, { status: 400 });
    }

    if (farmIdsInput.length === 0) {
      return NextResponse.json({ error: "Select at least one farm." }, { status: 400 });
    }

    if (body.area != null && (!Number.isFinite(body.area) || body.area <= 0)) {
      return NextResponse.json({ error: "Area must be a positive number." }, { status: 400 });
    }

    if (body.status && !VALID_STATUSES.has(body.status)) {
      return NextResponse.json({ error: "Invalid health status." }, { status: 400 });
    }

    if (body.growthStage && !(body.growthStage in GrowthStage)) {
      return NextResponse.json({ error: "Invalid growth stage." }, { status: 400 });
    }

    const farms = await prisma.farm.findMany({
      where: { id: { in: farmIdsInput }, ...farmWhereForUser(auth.user!) },
      select: { id: true, organizationId: true },
    });

    if (farms.length !== farmIdsInput.length) {
      return NextResponse.json({ error: "One or more farms were not found." }, { status: 404 });
    }

    const organizationId = farms[0].organizationId;
    const farmId = farms[0].id;
    const trackingData = hasTrackingData(body);

    const crop = await prisma.$transaction(async (tx) => {
      const created = await tx.crop.create({
        data: {
          name,
          variety: body.variety?.trim() || null,
          category: body.category?.trim() || null,
          organizationId,
          farmCrops: { connect: farms.map((farm) => ({ id: farm.id })) },
        },
      });

      if (!trackingData) {
        return created;
      }

      let field = await tx.field.findFirst({ where: { farmId } });
      if (!field) {
        field = await tx.field.create({
          data: {
            name: `${name} field`,
            area: body.area ?? null,
            farmId,
          },
        });
      } else if (body.area != null) {
        field = await tx.field.update({
          where: { id: field.id },
          data: { area: body.area },
        });
      }

      await tx.cropCycle.create({
        data: {
          name: `${name} cycle`,
          cropId: created.id,
          fieldId: field.id,
          growthStage: (body.growthStage as GrowthStage) || GrowthStage.PLANNING,
          plantingDate: body.plantingDate ? new Date(body.plantingDate) : null,
          expectedHarvestDate: body.expectedHarvestDate ? new Date(body.expectedHarvestDate) : null,
          notes: body.notes?.trim() || null,
          status: body.status && VALID_STATUSES.has(body.status) ? body.status : "active",
        },
      });

      return created;
    });

    const cropWithRelations = await prisma.crop.findUnique({
      where: { id: crop.id },
      include: {
        farmCrops: true,
        cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    return NextResponse.json({ crop: mapCrop(cropWithRelations!) }, { status: 201 });
  } catch (error) {
    console.error("[crops POST]", error);
    return NextResponse.json({ error: "Unable to create crop." }, { status: 500 });
  }
}
