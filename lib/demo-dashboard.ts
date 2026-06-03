/** Dashboard widget sample data (Nigeria case study). */

export const dashboardStats = {
  totalFarms: 2,
  activeFarms: 2,
  totalFields: 4,
  plantedFields: 3,
  totalCrops: 4,
  activeCropCycles: 3,
  pendingTasks: 5,
  urgentTasks: 1,
  lowInventoryItems: 2,
  estimatedYield: 395,
  yieldUnit: "tons",
};

export const dashboardWeather = {
  temperature: 28.5,
  humidity: 65,
  conditions: "sunny",
  windSpeed: 12.5,
};

export const dashboardCropStatus = [
  { id: 1, name: "2026 Rainy Season Maize", stage: "Vegetative", field: "North Plot A", progress: 45, status: "healthy" },
  { id: 2, name: "2026 Irrigated Rice", stage: "Flowering", field: "South Plot B", progress: 78, status: "attention" },
  { id: 3, name: "2026 Cassava Cycle", stage: "Harvest Ready", field: "Cassava Plot", progress: 95, status: "ready" },
];

export const dashboardInventoryAlerts = [
  { id: 1, name: "NPK 15-15-15 Fertilizer", quantity: 5000, minQuantity: 1000, unit: "kg", status: "warning" },
  { id: 2, name: "Herbicide - Paraquat", quantity: 25, minQuantity: 10, unit: "liters", status: "ok" },
  { id: 3, name: "Maize Seeds (SAMMAZ 52)", quantity: 200, minQuantity: 50, unit: "kg", status: "ok" },
];

export const dashboardUpcomingTasks = [
  { id: 1, title: "Inspect irrigation pump", dueDate: "May 12, 2026", priority: "high", assignee: "Ibrahim Musa" },
  { id: 2, title: "Schedule cassava harvest", dueDate: "May 18, 2026", priority: "urgent", assignee: "Amina Bello" },
  { id: 3, title: "Order fertilizer from Kaduna depot", dueDate: "May 20, 2026", priority: "medium", assignee: "Amina Bello" },
  { id: 4, title: "Tractor servicing", dueDate: "May 22, 2026", priority: "normal", assignee: "Chidi Okafor" },
];

export const dashboardRecentActivities = [
  { id: 1, type: "harvest", title: "Completed NPK application on North Plot A", user: "Ibrahim Musa", time: "2 hours ago" },
  { id: 2, type: "task", title: "Task assigned: Irrigation check", user: "Amina Bello", time: "4 hours ago" },
  { id: 3, type: "alert", title: "Low inventory alert: NPK fertilizer", user: "System", time: "6 hours ago" },
  { id: 4, type: "crop", title: "Fall armyworm alert on South Plot B", user: "Ibrahim Musa", time: "8 hours ago" },
];

export const dashboardYieldTrends = [
  { month: "Jan", yield: 8.4 },
  { month: "Feb", yield: 9.1 },
  { month: "Mar", yield: 9.8 },
  { month: "Apr", yield: 10.6 },
  { month: "May", yield: 11.4 },
  { month: "Jun", yield: 12.4 },
];

export const dashboardRevenue = {
  total: 42_500_000,
  change: "+12.4%",
  cropSales: 29_800_000,
  grants: 8_200_000,
  other: 4_500_000,
  seasonTarget: 48_000_000,
};
