import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";

const periods = new Set(["before_agrisaas", "with_agrisaas"]);
const directions = new Set(["income", "expense"]);

function summarize(rows: { amount: number; direction: string }[]) {
  const income = rows.filter((row) => row.direction === "income").reduce((sum, row) => sum + row.amount, 0);
  const expenses = rows.filter((row) => row.direction === "expense").reduce((sum, row) => sum + row.amount, 0);
  return { income, expenses, net: income - expenses, loss: Math.max(0, expenses - income), records: rows.length };
}

export async function GET() {
  const auth = await requirePermission("canViewFarms");
  if (auth.error) return auth.error;
  const user = auth.user!;
  const farmIds = await farmIdsForUser(prisma, user);
  const records = await prisma.financialRecord.findMany({ where: user.organizationId ? { organizationId: user.organizationId, OR: [{ farmId: null }, { farmId: { in: farmIds } }] } : { recordedById: user.id }, orderBy: { occurredAt: "desc" } });
  const before = records.filter((record) => record.period === "before_agrisaas");
  const after = records.filter((record) => record.period === "with_agrisaas");
  const monthly = new Map<string, { before: number; after: number }>();
  for (const record of records) {
    const month = record.occurredAt.toISOString().slice(0, 7);
    const point = monthly.get(month) ?? { before: 0, after: 0 };
    point[record.period === "before_agrisaas" ? "before" : "after"] += record.direction === "income" ? record.amount : -record.amount;
    monthly.set(month, point);
  }
  const farms = await prisma.farm.findMany({
    where: { id: { in: farmIds } },
    include: {
      inventories: { include: { inventoryLogs: true } },
      livestock: { select: { headCount: true, status: true, healthStatus: true } },
      fields: { include: { cropCycles: { include: { harvestLogs: true, pestReports: true } } } },
    },
  });
  const operationalProof = farms.map((farm) => {
    const inventory = farm.inventories;
    const cropInventory = inventory.filter((item) => item.category === "crop_input");
    const livestockInventory = inventory.filter((item) => item.category === "livestock_feed" || item.category === "livestock_health");
    const spent = (items: typeof inventory) => items.flatMap((item) => item.inventoryLogs.map((log) => log.quantity < 0 ? Math.abs(log.quantity) * (item.unitPrice ?? 0) : 0)).reduce((a, b) => a + b, 0);
    const wasted = (items: typeof inventory) => items.flatMap((item) => item.inventoryLogs.map((log) => log.type === "wastage" ? Math.abs(log.quantity) * (item.unitPrice ?? 0) : 0)).reduce((a, b) => a + b, 0);
    const shortfall = (items: typeof inventory) => items.reduce((sum, item) => sum + (item.minQuantity != null && item.quantity < item.minQuantity ? (item.minQuantity - item.quantity) * (item.unitPrice ?? 0) : 0), 0);
    const cycles = farm.fields.flatMap((field) => field.cropCycles);
    const harvestQuantity = cycles.flatMap((cycle) => cycle.harvestLogs).reduce((sum, log) => sum + log.quantity, 0);
    const severePests = cycles.flatMap((cycle) => cycle.pestReports).filter((report) => report.severity === "high" || report.severity === "critical").length;
    const deceasedHeads = farm.livestock.filter((animal) => animal.status === "DECEASED").reduce((sum, animal) => sum + animal.headCount, 0);
    const healthRisks = farm.livestock.filter((animal) => animal.healthStatus === "CRITICAL" || animal.healthStatus === "TREATMENT" || animal.status === "QUARANTINE").reduce((sum, animal) => sum + animal.headCount, 0);
    return {
      farmId: farm.id, farm: farm.name, monitoredSince: farm.createdAt,
      crop: { trackedItems: cropInventory.length, recordedInputCost: spent(cropInventory), recordedWastage: wasted(cropInventory), stockAtRiskValue: shortfall(cropInventory), failedCycles: cycles.filter((cycle) => cycle.status === "failed").length, harvestQuantity, severePests },
      livestock: { trackedItems: livestockInventory.length, recordedInputCost: spent(livestockInventory), recordedWastage: wasted(livestockInventory), stockAtRiskValue: shortfall(livestockInventory), deceasedHeads, healthRisks },
    };
  });
  return NextResponse.json({
    before: summarize(before),
    after: summarize(after),
    improvement: summarize(after).net - summarize(before).net,
    monthly: [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, values]) => ({ month, ...values })),
    records: records.map((record) => ({ ...record, occurredAt: record.occurredAt.toISOString() })),
    operationalProof,
  });
}

export async function POST(request: Request) {
  const gate = await requirePermission("canManageFarms");
  if (gate.error) return gate.error;
  const user = gate.user!;
  const body = await request.json() as Record<string, unknown>;
  const text = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
  const amount = typeof body.amount === "number" ? body.amount : Number(body.amount);
  const period = text("period");
  const direction = text("direction");
  const occurredAt = new Date(text("occurredAt"));
  if (!user.organizationId) return NextResponse.json({ error: "Organization required." }, { status: 400 });
  if (!periods.has(period) || !directions.has(direction) || !Number.isFinite(amount) || amount <= 0 || Number.isNaN(occurredAt.getTime())) {
    return NextResponse.json({ error: "Enter a valid period, direction, date, and positive amount." }, { status: 400 });
  }
  const farmId = text("farmId") || null;
  if (farmId) {
    const farmIds = await farmIdsForUser(prisma, user);
    if (!farmIds.includes(farmId)) return NextResponse.json({ error: "Farm not found." }, { status: 404 });
  }
  const record = await prisma.financialRecord.create({ data: { organizationId: user.organizationId, farmId, occurredAt, period, direction, category: text("category") || "other", amount, currency: "NGN", description: text("description") || null, evidenceRef: text("evidenceRef") || null, recordedById: user.id } });
  await prisma.activityLog.create({ data: { userId: user.id, action: "create", resource: "financial-record", resourceId: record.id, details: { period, direction, amount, category: record.category } } });
  return NextResponse.json({ record }, { status: 201 });
}

export async function DELETE(request: Request) {
  const gate = await requirePermission("canManageFarms");
  if (gate.error) return gate.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Record ID is required." }, { status: 400 });
  const record = await prisma.financialRecord.findFirst({ where: { id, organizationId: gate.user!.organizationId ?? undefined } });
  if (!record) return NextResponse.json({ error: "Financial record not found." }, { status: 404 });
  await prisma.financialRecord.delete({ where: { id } });
  return NextResponse.json({ message: "Financial record removed." });
}
