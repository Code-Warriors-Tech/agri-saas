import { NextResponse } from "next/server";
import { InventoryType, NotificationType } from "@prisma/client";
import { requireAuth } from "../../../lib/api-auth";
import { deliverNotification } from "../../../lib/deliver-notification";
import { mapInventoryRow } from "../../../lib/mappers";
import { canRecordInventory } from "../../../lib/permissions";
import { syncOperationalInventory } from "../../../lib/inventory-sync";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser, farmWhereForUser } from "../../../lib/scope";

const INVENTORY_TYPES = new Set<string>(Object.values(InventoryType));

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

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    if (!canRecordInventory(auth.user!.role)) {
      return NextResponse.json(
        { error: "You do not have permission to record inventory." },
        { status: 403 },
      );
    }

    const body = (await request.json()) as {
      name?: string;
      farmId?: string;
      type?: string;
      quantity?: number;
      unit?: string;
      minQuantity?: number;
      unitPrice?: number;
      category?: string;
      storageLocation?: string;
    };

    const name = body.name?.trim();
    const farmId = body.farmId?.trim();
    const type = (body.type?.trim().toUpperCase() ?? "OTHER") as InventoryType;
    const quantity = body.quantity;
    const unit = body.unit?.trim() || "kg";

    if (!name || !farmId || quantity == null || Number.isNaN(quantity) || quantity < 0) {
      return NextResponse.json(
        { error: "Item name, farm, and a valid quantity are required." },
        { status: 400 },
      );
    }

    if (!INVENTORY_TYPES.has(type)) {
      return NextResponse.json({ error: "Invalid inventory type." }, { status: 400 });
    }

    const farm = await prisma.farm.findFirst({
      where: { id: farmId, ...farmWhereForUser(auth.user!) },
      select: { id: true },
    });

    if (!farm) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const minQuantity =
      body.minQuantity != null && !Number.isNaN(body.minQuantity) && body.minQuantity >= 0
        ? body.minQuantity
        : null;
    const unitPrice =
      body.unitPrice != null && !Number.isNaN(body.unitPrice) && body.unitPrice >= 0
        ? body.unitPrice
        : null;

    const item = await prisma.inventory.create({
      data: {
        name,
        farmId,
        type,
        quantity,
        unit,
        minQuantity,
        unitPrice,
        category: body.category?.trim() || null,
        storageLocation: body.storageLocation?.trim() || null,
      },
      include: { farm: { select: { name: true } } },
    });

    await prisma.inventoryLog.create({
      data: {
        inventoryId: item.id,
        userId: auth.user!.id,
        type: "opening_balance",
        quantity,
        unit,
        reference: "Opening stock recorded in AgriSaaS",
      },
    });

    await prisma.inventoryLog.create({
      data: {
        inventoryId: item.id,
        userId: auth.user!.id,
        type: "opening_balance",
        quantity,
        unit,
        reference: "Opening stock recorded in AgriSaaS",
      },
    });

    if (minQuantity != null && quantity <= minQuantity) {
      await deliverNotification({
        userId: auth.user!.id,
        title: "Low inventory alert",
        message: `${name} is at or below the minimum threshold (${quantity} ${unit}).`,
        type: NotificationType.INVENTORY,
        priority: "high",
        actionUrl: "/inventory",
        metadata: { inventoryId: item.id, currentStock: quantity, minStock: minQuantity },
      });
    }

    return NextResponse.json({ inventory: mapInventoryRow(item) }, { status: 201 });
  } catch (error) {
    console.error("[inventory POST]", error);
    return NextResponse.json({ error: "Unable to add inventory item." }, { status: 500 });
  }
}
