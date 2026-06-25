import { GrowthStage } from "@prisma/client";
import { NextResponse } from "next/server";
import { requirePermission } from "../../../../../lib/api-auth";
import { mapCrop } from "../../../../../lib/mappers";
import { prisma } from "../../../../../lib/prisma";
import { cropInFarmScope, farmIdsForUser } from "../../../../../lib/scope";

type RouteContext = { params: { id: string } };

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageCrops");
    if (auth.error) {
      return auth.error;
    }

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const crop = await prisma.crop.findFirst({
      where: cropInFarmScope(params.id, farmIds),
      include: {
        farmCrops: true,
        cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    if (!crop) {
      return NextResponse.json({ error: "Crop not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      growthStage?: string;
      plantingDate?: string;
      expectedHarvestDate?: string;
      area?: number;
      notes?: string;
      fieldName?: string;
    };

    const farmId = crop.farmCrops[0]?.id;
    if (!farmId) {
      return NextResponse.json({ error: "Crop is not linked to a farm." }, { status: 400 });
    }

    let cycle = crop.cropCycles[0];

    if (!cycle) {
      let field = await prisma.field.findFirst({ where: { farmId } });
      if (!field) {
        field = await prisma.field.create({
          data: {
            name: body.fieldName?.trim() || `${crop.name} field`,
            area: body.area ?? null,
            farmId,
          },
        });
      }

      cycle = await prisma.cropCycle.create({
        data: {
          name: `${crop.name} cycle`,
          cropId: crop.id,
          fieldId: field.id,
          growthStage: (body.growthStage as GrowthStage) || GrowthStage.PLANNING,
          plantingDate: body.plantingDate ? new Date(body.plantingDate) : null,
          expectedHarvestDate: body.expectedHarvestDate ? new Date(body.expectedHarvestDate) : null,
          notes: body.notes?.trim() || null,
          status: "active",
        },
        include: { field: true },
      });

      if (body.area != null) {
        await prisma.field.update({
          where: { id: field.id },
          data: { area: body.area },
        });
      }
    } else {
      const updates: {
        growthStage?: GrowthStage;
        plantingDate?: Date | null;
        expectedHarvestDate?: Date | null;
        notes?: string | null;
      } = {};

      if (body.growthStage && body.growthStage in GrowthStage) {
        updates.growthStage = body.growthStage as GrowthStage;
      }
      if (body.plantingDate !== undefined) {
        updates.plantingDate = body.plantingDate ? new Date(body.plantingDate) : null;
      }
      if (body.expectedHarvestDate !== undefined) {
        updates.expectedHarvestDate = body.expectedHarvestDate ? new Date(body.expectedHarvestDate) : null;
      }
      if (body.notes !== undefined) {
        updates.notes = body.notes.trim() || null;
      }

      cycle = await prisma.cropCycle.update({
        where: { id: cycle.id },
        data: updates,
        include: { field: true },
      });

      if (body.area != null && cycle.fieldId) {
        await prisma.field.update({
          where: { id: cycle.fieldId },
          data: { area: body.area },
        });
      }
    }

    const updated = await prisma.crop.findUnique({
      where: { id: crop.id },
      include: {
        farmCrops: true,
        cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    return NextResponse.json({ crop: mapCrop(updated!), cycleId: cycle.id });
  } catch (error) {
    console.error("[crop cycle PUT]", error);
    return NextResponse.json({ error: "Unable to update crop tracking." }, { status: 500 });
  }
}
