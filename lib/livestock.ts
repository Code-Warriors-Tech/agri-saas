import { LivestockHealth, LivestockSpecies, LivestockStatus } from "@prisma/client";

export const LIVESTOCK_SPECIES: LivestockSpecies[] = [
  "CATTLE",
  "POULTRY",
  "GOATS",
  "SHEEP",
  "PIGS",
  "FISH",
  "OTHER",
];

export const LIVESTOCK_STATUSES: LivestockStatus[] = ["ACTIVE", "SOLD", "DECEASED", "QUARANTINE"];

export const LIVESTOCK_HEALTH: LivestockHealth[] = [
  "HEALTHY",
  "MONITORING",
  "TREATMENT",
  "CRITICAL",
];

export const LIVESTOCK_RECORD_TYPES = [
  "health_check",
  "vaccination",
  "weight",
  "feeding",
  "treatment",
  "movement",
  "other",
] as const;

export type LivestockRecordType = (typeof LIVESTOCK_RECORD_TYPES)[number];

const speciesLabels: Record<LivestockSpecies, string> = {
  CATTLE: "Cattle",
  POULTRY: "Poultry",
  GOATS: "Goats",
  SHEEP: "Sheep",
  PIGS: "Pigs",
  FISH: "Fish / aquaculture",
  OTHER: "Other",
};

const statusLabels: Record<LivestockStatus, string> = {
  ACTIVE: "Active",
  SOLD: "Sold",
  DECEASED: "Deceased",
  QUARANTINE: "Quarantine",
};

const healthLabels: Record<LivestockHealth, string> = {
  HEALTHY: "Healthy",
  MONITORING: "Monitoring",
  TREATMENT: "Under treatment",
  CRITICAL: "Critical",
};

export function formatLivestockSpecies(species: LivestockSpecies | string) {
  return speciesLabels[species as LivestockSpecies] ?? species;
}

export function formatLivestockStatus(status: LivestockStatus | string) {
  return statusLabels[status as LivestockStatus] ?? status;
}

export function formatLivestockHealth(health: LivestockHealth | string) {
  return healthLabels[health as LivestockHealth] ?? health;
}

export function isValidLivestockSpecies(value: string): value is LivestockSpecies {
  return LIVESTOCK_SPECIES.includes(value as LivestockSpecies);
}

export function isValidLivestockStatus(value: string): value is LivestockStatus {
  return LIVESTOCK_STATUSES.includes(value as LivestockStatus);
}

export function isValidLivestockHealth(value: string): value is LivestockHealth {
  return LIVESTOCK_HEALTH.includes(value as LivestockHealth);
}

export function isValidLivestockRecordType(value: string): value is LivestockRecordType {
  return (LIVESTOCK_RECORD_TYPES as readonly string[]).includes(value);
}

export function parseOptionalDate(value: string | undefined) {
  if (!value?.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
