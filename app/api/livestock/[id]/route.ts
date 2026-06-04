import { LivestockHealth, LivestockSpecies, LivestockStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../../lib/api-auth";
import {
  isValidLivestockHealth,
  isValidLivestockSpecies,
  isValidLivestockStatus,
  parseOptionalDate,
} from "../../../../lib/livestock";
import { mapLivestockDetail } from "../../../../lib/mappers";
import { prisma } from "../../../../lib/prisma";
import { farmIdsForUser } from "../../../../lib/scope";

type RouteContext = { params: { id: string } };

async function getLivestockForUser(id: string, user: { id: string; organizationId: string | null }) {
  const farmIds = await farmIdsForUser(prisma, user);
  if (farmIds.length === 0) {
    return null;
  }

  return prisma.livestock.findFirst({
    where: { id, farmId: { in: farmIds } },
    include: {
      farm: { select: { name: true } },
      records: { orderBy: { recordedAt: "desc" }, take: 50 },
    },
  });
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const livestock = await getLivestockForUser(params.id, auth.user!);
    if (!livestock) {
      return NextResponse.json({ error: "Livestock record not found." }, { status: 404 });
    }

    return NextResponse.json({ livestock: mapLivestockDetail(livestock) });
  } catch (error) {
    console.error("[livestock GET id]", error);
    return NextResponse.json({ error: "Unable to fetch livestock." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageLivestock");
    if (auth.error) {
      return auth.error;
    }

    const existing = await getLivestockForUser(params.id, auth.user!);
    if (!existing) {
      return NextResponse.json({ error: "Livestock record not found." }, { status: 404 });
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
      weightKg?: number | null;
      notes?: string;
      farmId?: string;
    };

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    let farmId = existing.farmId;
    if (body.farmId?.trim()) {
      if (!farmIds.includes(body.farmId.trim())) {
        return NextResponse.json({ error: "Farm not found." }, { status: 404 });
      }
      farmId = body.farmId.trim();
    }

    if (body.species?.trim() && !isValidLivestockSpecies(body.species.trim())) {
      return NextResponse.json({ error: "Invalid species." }, { status: 400 });
    }
    if (body.status?.trim() && !isValidLivestockStatus(body.status.trim())) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    if (body.healthStatus?.trim() && !isValidLivestockHealth(body.healthStatus.trim())) {
      return NextResponse.json({ error: "Invalid health status." }, { status: 400 });
    }

    const updated = await prisma.livestock.update({
      where: { id: params.id },
      data: {
        label: body.label?.trim() || undefined,
        species:
          body.species?.trim() && isValidLivestockSpecies(body.species.trim())
            ? (body.species.trim() as LivestockSpecies)
            : undefined,
        breed: body.breed !== undefined ? body.breed.trim() || null : undefined,
        tagId: body.tagId !== undefined ? body.tagId.trim() || null : undefined,
        headCount:
          body.headCount != null ? Math.max(1, Math.floor(body.headCount)) : undefined,
        sex: body.sex !== undefined ? body.sex.trim() || null : undefined,
        status:
          body.status?.trim() && isValidLivestockStatus(body.status.trim())
            ? (body.status.trim() as LivestockStatus)
            : undefined,
        healthStatus:
          body.healthStatus?.trim() && isValidLivestockHealth(body.healthStatus.trim())
            ? (body.healthStatus.trim() as LivestockHealth)
            : undefined,
        penLocation: body.penLocation !== undefined ? body.penLocation.trim() || null : undefined,
        birthDate: body.birthDate !== undefined ? parseOptionalDate(body.birthDate) ?? null : undefined,
        acquiredDate:
          body.acquiredDate !== undefined ? parseOptionalDate(body.acquiredDate) ?? null : undefined,
        weightKg:
          body.weightKg === null
            ? null
            : body.weightKg != null && body.weightKg > 0
              ? body.weightKg
              : undefined,
        notes: body.notes !== undefined ? body.notes.trim() || null : undefined,
        farmId,
      },
      include: {
        farm: { select: { name: true } },
        records: { orderBy: { recordedAt: "desc" }, take: 50 },
      },
    });

    return NextResponse.json({ livestock: mapLivestockDetail(updated) });
  } catch (error) {
    console.error("[livestock PATCH]", error);
    return NextResponse.json({ error: "Unable to update livestock." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageLivestock");
    if (auth.error) {
      return auth.error;
    }

    const existing = await getLivestockForUser(params.id, auth.user!);
    if (!existing) {
      return NextResponse.json({ error: "Livestock record not found." }, { status: 404 });
    }

    await prisma.livestock.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Livestock record removed." });
  } catch (error) {
    console.error("[livestock DELETE]", error);
    return NextResponse.json({ error: "Unable to delete livestock." }, { status: 500 });
  }
}
