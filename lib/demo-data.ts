/** Static Nigeria case-study data for pages without a live database connection. */

import { CASE_STUDY } from "./case-study";

export type Farm = {
  id: string;
  name: string;
  region: string;
  status: string;
  crops: string[];
  manager: string;
  area: string;
  soilType: string;
  lastInspection: string;
};

export type Crop = {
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

export type YieldTrend = {
  month: string;
  yield: number;
};

export type CropArea = {
  crop: string;
  hectares: number;
};

const sampleFarms: Farm[] = [
  {
    id: "farm-1",
    name: "Green Plateau Farms",
    region: "Kaduna State",
    status: "Healthy",
    crops: ["maize", "rice"],
    manager: "Amina Bello",
    area: "15 ha",
    soilType: "Sandy loam",
    lastInspection: "Apr 28, 2026",
  },
  {
    id: "farm-2",
    name: "Benue Yam Estate",
    region: "Benue State",
    status: "Needs irrigation",
    crops: ["yam", "cassava"],
    manager: "Ibrahim Musa",
    area: "18 ha",
    soilType: "Loamy clay",
    lastInspection: "Apr 24, 2026",
  },
  {
    id: "farm-3",
    name: "Oyo Agro Hub",
    region: "Oyo State",
    status: "Harvest ready",
    crops: ["cassava", "maize"],
    manager: "Fatima Yusuf",
    area: "11 ha",
    soilType: "Ferralsol",
    lastInspection: "Apr 30, 2026",
  },
];

const sampleCrops: Crop[] = [
  {
    id: "crop-1",
    name: "Maize",
    farm: "Green Plateau Farms",
    area: "9 ha",
    nextAction: "Monitor rainfall",
    variety: "SAMMAZ 52",
    growthStage: "Vegetative",
    plantingDate: "Mar 12, 2026",
    harvestWindow: "Jul 15 - Aug 4, 2026",
    health: "Stable",
  },
  {
    id: "crop-2",
    name: "Rice",
    farm: "Green Plateau Farms",
    area: "6 ha",
    nextAction: "Apply NPK top-dress",
    variety: "FARO 44",
    growthStage: "Flowering",
    plantingDate: "Mar 25, 2026",
    harvestWindow: "Aug 18 - Sep 5, 2026",
    health: "Healthy",
  },
  {
    id: "crop-3",
    name: "Yam",
    farm: "Benue Yam Estate",
    area: "12 ha",
    nextAction: "Mound maintenance",
    variety: "White yam (Dioscorea rotundata)",
    growthStage: "Bulking",
    plantingDate: "Feb 22, 2026",
    harvestWindow: "Nov 20 - Dec 15, 2026",
    health: "Needs attention",
  },
  {
    id: "crop-4",
    name: "Cassava",
    farm: "Oyo Agro Hub",
    area: "5 ha",
    nextAction: "Prepare for harvest",
    variety: "TMS 30572",
    growthStage: "Maturing",
    plantingDate: "Feb 10, 2026",
    harvestWindow: "May 22 - Jun 8, 2026",
    health: "Harvest ready",
  },
];

const yieldTrends: YieldTrend[] = [
  { month: "Jan", yield: 8.4 },
  { month: "Feb", yield: 9.1 },
  { month: "Mar", yield: 9.8 },
  { month: "Apr", yield: 10.6 },
  { month: "May", yield: 11.4 },
  { month: "Jun", yield: 12.4 },
];

function parseHectares(area: string) {
  return Number.parseFloat(area) || 0;
}

export function getSampleFarms() {
  return sampleFarms;
}

export function getSampleCrops() {
  return sampleCrops;
}

export function getYieldTrends() {
  return yieldTrends;
}

export function getCropAreas(): CropArea[] {
  return sampleCrops.map((crop) => ({
    crop: crop.name,
    hectares: parseHectares(crop.area),
  }));
}

export function getSampleStats() {
  return [
    { label: "Farms", value: sampleFarms.length },
    { label: "Crops", value: sampleCrops.length },
    { label: "Estimated yield", value: "12.4 t" },
    { label: "Team members", value: 5 },
    { label: "Region", value: CASE_STUDY.country },
  ];
}
