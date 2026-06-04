import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { mapEquipmentRow } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const equipment = await prisma.equipment.findMany({
      where: { farmId: { in: farmIds } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ equipment: equipment.map(mapEquipmentRow) });
  } catch (error) {
    console.error("[equipment]", error);
    return NextResponse.json({ error: "Unable to fetch equipment." }, { status: 500 });
  }
}
