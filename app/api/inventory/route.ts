import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { mapInventoryRow } from "../../../lib/mappers";
import { syncOperationalInventory } from "../../../lib/inventory-sync";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const farmIds = await farmIdsForUser(prisma, auth.user!);
    await syncOperationalInventory(farmIds);

    const items = await prisma.inventory.findMany({
      where: { farmId: { in: farmIds } },
      orderBy: { name: "asc" },
      include: { farm: { select: { name: true } } },
    });

    return NextResponse.json({ inventory: items.map(mapInventoryRow) });
  } catch (error) {
    console.error("[inventory]", error);
    return NextResponse.json({ error: "Unable to fetch inventory." }, { status: 500 });
  }
}
