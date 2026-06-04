import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { mapEquipmentRow } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser, farmWhereForUser } from "../../../lib/scope";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const equipment = await prisma.equipment.findMany({
      where: { farmId: { in: farmIds } },
      include: { farm: { select: { name: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ equipment: equipment.map(mapEquipmentRow) });
  } catch (error) {
    console.error("[equipment GET]", error);
    return NextResponse.json({ error: "Unable to fetch equipment." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission("canRegisterEquipment");
    if (auth.error) {
      return auth.error;
    }

    const body = (await request.json()) as {
      name?: string;
      type?: string;
      farmId?: string;
      model?: string;
      serialNumber?: string;
      status?: string;
      condition?: string;
    };

    const name = body.name?.trim();
    const type = body.type?.trim();
    const farmId = body.farmId?.trim();

    if (!name || !type || !farmId) {
      return NextResponse.json(
        { error: "Equipment name, type, and farm are required." },
        { status: 400 }
      );
    }

    const farm = await prisma.farm.findFirst({
      where: { id: farmId, ...farmWhereForUser(auth.user!) },
      select: { id: true },
    });

    if (!farm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const status = body.status?.trim() || "available";
    const condition = body.condition?.trim() || "good";
    const allowedStatuses = ["available", "in_use", "maintenance", "broken"];
    const allowedConditions = ["new", "good", "fair", "poor"];

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    if (!allowedConditions.includes(condition)) {
      return NextResponse.json({ error: "Invalid condition." }, { status: 400 });
    }

    const equipment = await prisma.equipment.create({
      data: {
        name,
        type,
        farmId,
        model: body.model?.trim() || null,
        serialNumber: body.serialNumber?.trim() || null,
        status,
        condition,
      },
      include: { farm: { select: { name: true } } },
    });

    return NextResponse.json({ equipment: mapEquipmentRow(equipment) }, { status: 201 });
  } catch (error) {
    console.error("[equipment POST]", error);
    return NextResponse.json({ error: "Unable to register equipment." }, { status: 500 });
  }
}
