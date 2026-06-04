export type FarmListItem = {
  id: string;
  name: string;
  region: string;
  status: string;
  crops: string[];
  area?: string;
  soilType?: string;
  manager?: string;
  lastInspection?: string;
};

export type CropListItem = {
  id: string;
  name: string;
  farm: string;
  area: string;
  nextAction: string;
  variety: string;
  growthStage: string;
  plantingDate: string;
  harvestWindow: string;
  health: string;
};

export type YieldTrendPoint = { season: string; yield: number };
export type CropAreaPoint = { crop: string; hectares: number };

export type LivestockListItem = {
  id: string;
  label: string;
  species: string;
  speciesLabel: string;
  breed: string;
  farm: string;
  farmId: string;
  headCount: number;
  status: string;
  statusLabel: string;
  healthStatus: string;
  healthLabel: string;
  penLocation: string;
  tagId: string;
  weightKg: string;
  lastUpdated: string;
};

export type LivestockRecordItem = {
  id: string;
  type: string;
  title: string;
  notes: string;
  recordedAt: string;
};

export type LivestockDetail = LivestockListItem & {
  sex: string;
  birthDate: string;
  acquiredDate: string;
  notes: string;
  records: LivestockRecordItem[];
};
