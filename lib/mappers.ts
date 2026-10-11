import type {
  Crop,
  CropCycle,
  Farm,
  Field,
  GrowthStage,
  Inventory,
  Livestock,
  LivestockRecord,
  Task,
} from "@prisma/client";
import type { CropListItem, FarmListItem, LivestockDetail, LivestockListItem, LivestockRecordItem } from "./types";
import { formatLivestockHealth, formatLivestockSpecies, formatLivestockStatus } from "./livestock";

function formatGrowthStage(stage: GrowthStage | string | undefined) {
  if (!stage) return "—";
  return String(stage).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function mapFarm(
  farm: Farm & { crops?: Crop[]; owner?: { name: string } | null }
): FarmListItem {
  return {
    id: farm.id,
    name: farm.name,
    region: farm.region,
    status: farm.status,
    crops: farm.crops?.map((c) => c.name) ?? [],
    area: farm.totalArea != null ? `${farm.totalArea} ${farm.areaUnit}` : "—",
    soilType: farm.soilType ?? "—",
    manager: farm.owner?.name ?? "—",
    lastInspection: formatDate(farm.updatedAt),
  };
}

export function mapCrop(
  crop: Crop & {
    farmCrops?: Farm[];
    cropCycles?: (CropCycle & { field?: Field | null })[];
  }
): CropListItem {
  const cycle = crop.cropCycles?.[0];
  const farm = crop.farmCrops?.[0];
  const health =
    cycle?.status === "failed"
      ? "At risk"
      : cycle?.status === "completed"
        ? "Harvested"
        : "Stable";

  return {
    id: crop.id,
    name: crop.name,
    farm: crop.farmCrops?.map((f) => f.name).join(", ") || "—",
    area: cycle?.field?.area != null ? `${cycle.field.area} ha` : "—",
    nextAction: cycle?.notes?.trim() || "—",
    variety: crop.variety ?? "—",
    growthStage: formatGrowthStage(cycle?.growthStage),
    plantingDate: formatDate(cycle?.plantingDate),
    harvestWindow: formatDate(cycle?.expectedHarvestDate),
    health,
  };
}

export function mapTaskRow(
  task: Task & { assignedTo?: { name: string } | null }
) {
  return {
    id: task.id,
    title: task.title,
    owner: task.assignedTo?.name ?? "Unassigned",
    assignedToId: task.assignedToId,
    due: formatDate(task.dueDate),
    priority: task.priority.charAt(0) + task.priority.slice(1).toLowerCase(),
    status: task.status.replace(/_/g, " "),
    statusCode: task.status,
  };
}

export function mapInventoryRow(item: Inventory & { farm?: Pick<Farm, "name"> | null }) {
  const low =
    item.minQuantity != null && item.quantity <= item.minQuantity;
  const alert = low
    ? "Low stock"
    : item.expiryDate && new Date(item.expiryDate) < new Date(Date.now() + 90 * 86400000)
      ? `Expires ${formatDate(item.expiryDate)}`
      : "OK";

  return {
    id: item.id,
    name: item.name,
    type: item.type,
    category: item.category ?? "general",
    farmId: item.farmId,
    farm: item.farm?.name ?? "—",
    unit: item.unit,
    quantityValue: item.quantity,
    unitPrice: item.unitPrice,
    quantity: `${item.quantity.toLocaleString("en-NG")} ${item.unit}`,
    reorder: item.minQuantity != null ? `${item.minQuantity} ${item.unit}` : "—",
    location: item.storageLocation ?? item.farm?.name ?? "—",
    alert,
  };
}

export function mapLivestock(
  item: Livestock & { farm?: Pick<Farm, "name"> | null }
): LivestockListItem {
  return {
    id: item.id,
    label: item.label,
    species: item.species,
    speciesLabel: formatLivestockSpecies(item.species),
    breed: item.breed ?? "—",
    farm: item.farm?.name ?? "—",
    farmId: item.farmId,
    headCount: item.headCount,
    status: item.status,
    statusLabel: formatLivestockStatus(item.status),
    healthStatus: item.healthStatus,
    healthLabel: formatLivestockHealth(item.healthStatus),
    penLocation: item.penLocation ?? "—",
    tagId: item.tagId ?? "—",
    weightKg: item.weightKg != null ? `${item.weightKg} kg` : "—",
    lastUpdated: formatDate(item.updatedAt),
  };
}

export function mapLivestockRecord(record: LivestockRecord): LivestockRecordItem {
  return {
    id: record.id,
    type: record.type.replace(/_/g, " "),
    title: record.title,
    notes: record.notes ?? "—",
    recordedAt: formatDate(record.recordedAt),
  };
}

export function mapLivestockDetail(
  item: Livestock & {
    farm?: Pick<Farm, "name"> | null;
    records?: LivestockRecord[];
  }
): LivestockDetail {
  const base = mapLivestock(item);
  return {
    ...base,
    sex: item.sex ?? "—",
    birthDate: formatDate(item.birthDate),
    acquiredDate: formatDate(item.acquiredDate),
    notes: item.notes ?? "—",
    records: (item.records ?? []).map(mapLivestockRecord),
  };
}

export function mapEquipmentRow(
  equipment: {
    id: string;
    name: string;
    type: string;
    status: string;
    condition: string;
    nextMaintenance: Date | null;
    farm?: { name: string } | null;
  }
) {
  return {
    id: equipment.id,
    name: equipment.name,
    type: equipment.type,
    farm: equipment.farm?.name ?? "—",
    status: equipment.status.replace(/_/g, " "),
    condition: equipment.condition,
    service: formatDate(equipment.nextMaintenance),
  };
}
