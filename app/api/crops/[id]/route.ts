import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../../lib/api-auth";
import { mapCrop } from "../../../../lib/mappers";
import { prisma } from "../../../../lib/prisma";
import { cropInFarmScope, farmIdsForUser } from "../../../../lib/scope";

type RouteContext = { params: { id: string } };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    if (farmIds.length === 0) {
      return NextResponse.json({ error: "Crop not found." }, { status: 404 });
    }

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

    return NextResponse.json({ crop: mapCrop(crop) });
  } catch (error) {
    console.error("[crops GET id]", error);
    return NextResponse.json({ error: "Unable to fetch crop." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageCrops");
    if (auth.error) {
      return auth.error;
    }

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const existing = await prisma.crop.findFirst({
      where: cropInFarmScope(params.id, farmIds),
    });

    if (!existing) {
      return NextResponse.json({ error: "Crop not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      name?: string;
      variety?: string;
      category?: string;
      description?: string;
    };

    const crop = await prisma.crop.update({
      where: { id: params.id },
      data: {
        name: body.name?.trim(),
        variety: body.variety?.trim(),
        category: body.category?.trim(),
        description: body.description?.trim(),
      },
      include: {
        farmCrops: true,
        cropCycles: { include: { field: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    return NextResponse.json({ crop: mapCrop(crop) });
  } catch (error) {
    console.error("[crops PATCH]", error);
    return NextResponse.json({ error: "Unable to update crop." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageCrops");
    if (auth.error) {
      return auth.error;
    }

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const existing = await prisma.crop.findFirst({
      where: cropInFarmScope(params.id, farmIds),
    });

    if (!existing) {
      return NextResponse.json({ error: "Crop not found." }, { status: 404 });
    }

    await prisma.crop.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Crop deleted successfully." });
  } catch (error) {
    console.error("[crops DELETE]", error);
    return NextResponse.json({ error: "Unable to delete crop." }, { status: 500 });
  }
}
