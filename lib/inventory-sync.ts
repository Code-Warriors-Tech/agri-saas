import { InventoryType } from "@prisma/client";
import { prisma } from "./prisma";

type ActivityData = {
  material?: string;
  item?: string;
  quantity?: number;
  unit?: string;
  type?: string;
};

const materialTypeMap: Record<string, InventoryType> = {
  seed: InventoryType.SEED,
  fertilizer: InventoryType.FERTILIZER,
  pesticide: InventoryType.PESTICIDE,
  herbicide: InventoryType.HERBICIDE,
  fuel: InventoryType.FUEL,
};

function resolveInventoryType(material: string, activityType: string) {
  const key = `${material} ${activityType}`.toLowerCase();
  for (const [needle, type] of Object.entries(materialTypeMap)) {
    if (key.includes(needle)) {
      return type;
    }
  }
  return InventoryType.OTHER;
}

export async function syncOperationalInventory(farmIds: string[]) {
  if (farmIds.length === 0) {
    return;
  }

  const activities = await prisma.activity.findMany({
    where: {
      status: "completed",
      field: { farmId: { in: farmIds } },
    },
    include: { field: { select: { farmId: true } } },
  });

  for (const activity of activities) {
    const data = (activity.data ?? {}) as ActivityData;
    const material = data.material?.trim() || data.item?.trim();
    const quantity = data.quantity;

    if (!material || quantity == null || quantity <= 0 || !activity.field?.farmId) {
      continue;
    }

    const unit = data.unit?.trim() || "units";
    const existing = await prisma.inventory.findFirst({
      where: { farmId: activity.field.farmId, name: material },
    });

    if (existing) {
      await prisma.inventory.update({
        where: { id: existing.id },
        data: { quantity: Math.max(existing.quantity, quantity) },
      });
      continue;
    }

    await prisma.inventory.create({
      data: {
        name: material,
        type: resolveInventoryType(material, activity.type),
        quantity,
        unit,
        farmId: activity.field.farmId,
        category: activity.type,
        storageLocation: activity.field.farmId,
      },
    });
  }
}
