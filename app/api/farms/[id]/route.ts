import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../../lib/api-auth";
import { mapFarm } from "../../../../lib/mappers";
import { prisma } from "../../../../lib/prisma";
import { farmWhereForUser } from "../../../../lib/scope";

type RouteContext = { params: { id: string } };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const farm = await prisma.farm.findFirst({
      where: { id: params.id, ...farmWhereForUser(auth.user!) },
      include: {
        crops: true,
        owner: { select: { name: true } },
        fields: true,
      },
    });

    if (!farm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    return NextResponse.json({ farm: mapFarm(farm) });
  } catch (error) {
    console.error("[farms GET id]", error);
    return NextResponse.json({ error: "Unable to fetch farm." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageFarms");
    if (auth.error) {
      return auth.error;
    }

    const existingFarm = await prisma.farm.findFirst({
      where: { id: params.id, ...farmWhereForUser(auth.user!) },
    });

    if (!existingFarm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      name?: string;
      region?: string;
      status?: string;
      address?: string;
      totalArea?: number;
      soilType?: string;
      irrigationType?: string;
    };

    const farm = await prisma.farm.update({
      where: { id: params.id },
      data: {
        name: body.name?.trim(),
        region: body.region?.trim(),
        status: body.status?.trim(),
        address: body.address?.trim(),
        totalArea: body.totalArea,
        soilType: body.soilType?.trim(),
        irrigationType: body.irrigationType?.trim(),
      },
      include: {
        crops: true,
        owner: { select: { name: true } },
      },
    });

    return NextResponse.json({ farm: mapFarm(farm) });
  } catch (error) {
    console.error("[farms PATCH]", error);
    return NextResponse.json({ error: "Unable to update farm." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageFarms");
    if (auth.error) {
      return auth.error;
    }

    const existingFarm = await prisma.farm.findFirst({
      where: { id: params.id, ...farmWhereForUser(auth.user!) },
    });

    if (!existingFarm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    await prisma.farm.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Farm deleted successfully." });
  } catch (error) {
    console.error("[farms DELETE]", error);
    return NextResponse.json({ error: "Unable to delete farm." }, { status: 500 });
  }
}
