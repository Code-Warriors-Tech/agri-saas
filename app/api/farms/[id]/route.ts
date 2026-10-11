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
      totalArea?: number | null;
      soilType?: string | null;
      irrigationType?: string;
    };

    const farm = await prisma.farm.update({
      where: { id: params.id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.region !== undefined ? { region: body.region.trim() } : {}),
        ...(body.status !== undefined ? { status: body.status.trim() } : {}),
        ...(body.address !== undefined ? { address: body.address.trim() } : {}),
        ...(body.totalArea !== undefined
          ? {
              totalArea:
                body.totalArea === null ||
                (typeof body.totalArea === "number" &&
                  Number.isFinite(body.totalArea) &&
                  body.totalArea > 0)
                  ? body.totalArea
                  : null,
            }
          : {}),
        ...(body.soilType !== undefined ? { soilType: body.soilType?.trim() || null } : {}),
        ...(body.irrigationType !== undefined
          ? { irrigationType: body.irrigationType.trim() }
          : {}),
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

    if (auth.user!.role !== "ADMIN" && auth.user!.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Only an Administrator can remove a farm." },
        { status: 403 },
      );
    }

    const existingFarm = await prisma.farm.findFirst({
      where: { id: params.id, ...farmWhereForUser(auth.user!) },
    });

    if (!existingFarm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    // Retain financial and operational evidence needed to demonstrate farm improvement.
    await prisma.$transaction([
      prisma.farm.update({ where: { id: params.id }, data: { status: "archived" } }),
      prisma.activityLog.create({ data: { userId: auth.user!.id, action: "archive", resource: "farm", resourceId: params.id, details: { name: existingFarm.name } } }),
    ]);
    return NextResponse.json({ message: "Farm archived successfully. Its history has been retained." });
  } catch (error) {
    console.error("[farms DELETE]", error);
    return NextResponse.json({ error: "Unable to delete farm." }, { status: 500 });
  }
}
