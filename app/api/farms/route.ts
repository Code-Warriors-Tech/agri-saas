import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { mapFarm } from "../../../lib/mappers";
import { farmWhereForUser } from "../../../lib/scope";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }
    const session = { user: auth.user! };

    const farms = await prisma.farm.findMany({
      where: farmWhereForUser(session.user),
      include: {
        crops: true,
        owner: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ farms: farms.map(mapFarm) });
  } catch {
    return NextResponse.json({ error: "Unable to fetch farms." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission("canManageFarms");
    if (auth.error) {
      return auth.error;
    }
    const session = { user: auth.user! };

    if (!session.user.organizationId) {
      return NextResponse.json({ error: "Organization required." }, { status: 400 });
    }

    const body = (await request.json()) as {
      name?: string;
      region?: string;
      status?: string;
      totalArea?: number;
      soilType?: string;
      latitude?: number;
      longitude?: number;
    };

    const name = body.name?.trim();
    const region = body.region?.trim();
    const status = body.status?.trim() || "active";
    const soilType = body.soilType?.trim();
    const totalArea =
      typeof body.totalArea === "number" && Number.isFinite(body.totalArea) && body.totalArea > 0
        ? body.totalArea
        : undefined;
    const hasCoordinates =
      typeof body.latitude === "number" && Number.isFinite(body.latitude) && Math.abs(body.latitude) <= 90 &&
      typeof body.longitude === "number" && Number.isFinite(body.longitude) && Math.abs(body.longitude) <= 180;

    if (!name || !region) {
      return NextResponse.json(
        { error: "Farm name and region are required." },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findUnique({
      where: { id: session.user.organizationId },
      select: { maxFarms: true, _count: { select: { farms: { where: { status: { not: "archived" } } } } } },
    });
    if (!organization) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }
    if (organization._count.farms >= organization.maxFarms) {
      return NextResponse.json({ error: `Your plan allows up to ${organization.maxFarms} active farms. Archive a farm or upgrade your plan to add another.` }, { status: 403 });
    }

    const farm = await prisma.farm.create({
      data: {
        name,
        region,
        status,
        totalArea,
        soilType,
        gpsCoordinates: hasCoordinates ? { lat: body.latitude!, lng: body.longitude! } : undefined,
        organizationId: session.user.organizationId,
        ownerId: session.user.id,
      },
      include: {
        crops: true,
      },
    });

    const created = await prisma.farm.findUnique({
      where: { id: farm.id },
      include: { crops: true, owner: { select: { name: true } } },
    });

    return NextResponse.json({ farm: created ? mapFarm(created) : farm }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create farm." }, { status: 500 });
  }
}
