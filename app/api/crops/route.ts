import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { mapCrop } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser, farmWhereForUser } from "../../../lib/scope";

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
    };

    const name = body.name?.trim();
    const farmId = body.farmId?.trim();

    if (!name) {
      return NextResponse.json({ error: "Crop name is required." }, { status: 400 });
    }

    if (!farmId) {
      return NextResponse.json({ error: "Farm ID is required." }, { status: 400 });
    }

    const farm = await prisma.farm.findFirst({
      where: { id: farmId, ...farmWhereForUser(auth.user!) },
      select: { id: true, organizationId: true },
    });

    if (!farm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const crop = await prisma.crop.create({
      data: {
        name,
        variety: body.variety?.trim() || null,
        category: body.category?.trim() || null,
        organizationId: farm.organizationId,
        farmCrops: { connect: { id: farmId } },
      },
      include: {
        farmCrops: true,
        cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    return NextResponse.json({ crop: mapCrop(crop) }, { status: 201 });
  } catch (error) {
    console.error("[crops POST]", error);
    return NextResponse.json({ error: "Unable to create crop." }, { status: 500 });
  }
}
