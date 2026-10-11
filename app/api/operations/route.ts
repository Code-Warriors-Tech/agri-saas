import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";
import { canRecordInventory } from "../../../lib/permissions";
import { enforceRateLimit } from "../../../lib/rate-limit";

const resources = new Set(["fields", "activities", "pests", "harvests", "attendance", "weather", "inventory-logs", "audit"]);
const MAX_PAGE_SIZE = 100;

function validDate(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function pageSize(url: URL) {
  const requested = Number(url.searchParams.get("limit") ?? 50);
  return Number.isInteger(requested) && requested > 0 ? Math.min(requested, MAX_PAGE_SIZE) : 50;
}

async function context(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return { error: auth.error };
  const url = new URL(request.url);
  const resource = url.searchParams.get("resource") || "";
  if (!resources.has(resource)) {
    return { error: NextResponse.json({ error: "Unknown operations resource." }, { status: 400 }) };
  }
  return { auth, user: auth.user!, url, resource };
}

async function permittedFarmIds(user: { id: string; organizationId: string | null; role: string }) {
  return farmIdsForUser(prisma, user);
}

async function recordAudit(userId: string, action: string, resource: string, resourceId?: string, details?: object) {
  await prisma.activityLog.create({ data: { userId, action, resource, resourceId, details } });
}

export async function GET(request: Request) {
  const c = await context(request);
  if ("error" in c) return c.error;
  const { user, resource, url } = c;
  const farmIds = await permittedFarmIds(user);
  const take = pageSize(url);
  if (resource === "inventory-logs" && !canRecordInventory(user.role)) {
    return NextResponse.json({ error: "You do not have permission to record stock movements." }, { status: 403 });
  }
  const farmId = url.searchParams.get("farmId");
  const cropCycleId = url.searchParams.get("cropCycleId");
  if (farmId && !farmIds.includes(farmId)) return NextResponse.json({ error: "Farm not found." }, { status: 404 });

  if (resource === "fields") {
    const fields = await prisma.field.findMany({ where: { farmId: farmId || { in: farmIds } }, include: { farm: { select: { name: true } }, _count: { select: { cropCycles: true, activities: true } } }, orderBy: { name: "asc" } });
    return NextResponse.json({ fields });
  }
  if (resource === "activities") {
    const activities = await prisma.activity.findMany({ where: { field: { farmId: farmId || { in: farmIds } }, ...(cropCycleId ? { cropCycleId } : {}) }, include: { field: { select: { name: true, farm: { select: { name: true } } } }, cropCycle: { include: { crop: { select: { name: true } } } }, assignedTo: { select: { name: true } } }, orderBy: { scheduledDate: "desc" }, take });
    return NextResponse.json({ activities });
  }
  if (resource === "pests") {
    const pests = await prisma.pestReport.findMany({ where: { cropCycle: { field: { farmId: farmId || { in: farmIds } } }, ...(cropCycleId ? { cropCycleId } : {}) }, include: { cropCycle: { include: { crop: { select: { name: true } }, field: { select: { name: true } } } }, reportedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take });
    return NextResponse.json({ pests });
  }
  if (resource === "harvests") {
    const harvests = await prisma.harvestLog.findMany({ where: { cropCycle: { field: { farmId: farmId || { in: farmIds } } }, ...(cropCycleId ? { cropCycleId } : {}) }, include: { cropCycle: { include: { crop: { select: { name: true } }, field: { select: { name: true } } } } }, orderBy: { harvestDate: "desc" }, take });
    return NextResponse.json({ harvests });
  }
  if (resource === "weather") {
    const weather = await prisma.weatherLog.findMany({ where: { farmId: farmId || { in: farmIds } }, include: { farm: { select: { name: true } } }, orderBy: { recordedAt: "desc" }, take: 100 });
    return NextResponse.json({ weather });
  }
  if (resource === "inventory-logs") {
    const logs = await prisma.inventoryLog.findMany({ where: { inventory: { farmId: farmId || { in: farmIds } } }, include: { inventory: { select: { name: true, unit: true, farm: { select: { name: true } } } }, user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
    return NextResponse.json({ logs });
  }
  if (resource === "attendance") {
    const attendance = await prisma.attendance.findMany({ where: user.organizationId ? { user: { organizationId: user.organizationId } } : { userId: user.id }, include: { user: { select: { name: true, email: true } } }, orderBy: { date: "desc" }, take: 200 });
    return NextResponse.json({ attendance });
  }
  const auditGate = await requirePermission("canManageUsers");
  if (auditGate.error) return auditGate.error;
  const logs = await prisma.activityLog.findMany({ where: user.organizationId ? { user: { organizationId: user.organizationId } } : { userId: user.id }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take });
  return NextResponse.json({ logs });
}

export async function POST(request: Request) {
  const rateLimited = enforceRateLimit(request, "operations-write", 120, 60 * 1000);
  if (rateLimited) return rateLimited;
  const c = await context(request);
  if ("error" in c) return c.error;
  const { auth, user, resource } = c;
  const body = await request.json() as Record<string, unknown>;
  if (resource === "inventory-logs" && !canRecordInventory(user.role)) {
    return NextResponse.json({ error: "You do not have permission to record stock movements." }, { status: 403 });
  }
  const needsManage = !["attendance", "inventory-logs"].includes(resource);
  if (needsManage) {
    const permission = resource === "audit" ? "canManageUsers" : resource === "weather" ? "canManageFarms" : "canManageCrops";
    const gate = await requirePermission(permission);
    if (gate.error) return gate.error;
  }
  const farmIds = await permittedFarmIds(user);
  const text = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
  const number = (key: string) => typeof body[key] === "number" && Number.isFinite(body[key]) ? body[key] : null;
  const farmId = text("farmId");
  if (farmId && !farmIds.includes(farmId)) return NextResponse.json({ error: "Farm not found." }, { status: 404 });

  if (resource === "fields") {
    if (!farmId || !text("name")) return NextResponse.json({ error: "Farm and plot name are required." }, { status: 400 });
    const field = await prisma.field.create({ data: { farmId, name: text("name"), area: number("area"), soilType: text("soilType") || null, irrigationStatus: body.irrigationStatus === true, status: text("status") || "available" } });
    await recordAudit(user.id, "create", "field", field.id, { name: field.name });
    return NextResponse.json({ field }, { status: 201 });
  }
  if (resource === "activities") {
    const fieldId = text("fieldId");
    const field = await prisma.field.findFirst({ where: { id: fieldId, farmId: { in: farmIds } } });
    if (!field || !text("title")) return NextResponse.json({ error: "A valid plot and activity title are required." }, { status: 400 });
    const scheduledDate = validDate(text("scheduledDate"));
    if (text("scheduledDate") && !scheduledDate) return NextResponse.json({ error: "Enter a valid scheduled date." }, { status: 400 });
    const cropCycleId = text("cropCycleId");
    if (cropCycleId) {
      const cycle = await prisma.cropCycle.findFirst({ where: { id: cropCycleId, fieldId, field: { farmId: { in: farmIds } } } });
      if (!cycle) return NextResponse.json({ error: "Crop cycle must belong to the selected plot." }, { status: 400 });
    }
    const activity = await prisma.activity.create({ data: { fieldId, title: text("title"), type: text("type") || "other", description: text("description") || null, scheduledDate, status: text("status") || "pending", cropCycleId: cropCycleId || null, createdById: user.id } });
    await recordAudit(user.id, "create", "activity", activity.id, { title: activity.title });
    return NextResponse.json({ activity }, { status: 201 });
  }
  if (resource === "pests") {
    const cycle = await prisma.cropCycle.findFirst({ where: { OR: [{ id: text("cropCycleId") }, { cropId: text("cropCycleId") }], field: { farmId: { in: farmIds } } }, orderBy: { createdAt: "desc" } });
    if (!cycle || !text("name")) return NextResponse.json({ error: "A valid crop cycle and report name are required." }, { status: 400 });
    const pest = await prisma.pestReport.create({ data: { cropCycleId: cycle.id, reportedById: user.id, name: text("name"), pestType: text("pestType") || "pest", severity: text("severity") || "low", description: text("description") || null, affectedArea: number("affectedArea"), treatment: text("treatment") || null, status: text("status") || "open" } });
    await recordAudit(user.id, "create", "pest-report", pest.id, { name: pest.name });
    return NextResponse.json({ pest }, { status: 201 });
  }
  if (resource === "harvests") {
    const cycle = await prisma.cropCycle.findFirst({ where: { OR: [{ id: text("cropCycleId") }, { cropId: text("cropCycleId") }], field: { farmId: { in: farmIds } } }, orderBy: { createdAt: "desc" } });
    const quantity = number("quantity");
    if (!cycle || quantity == null || quantity <= 0) return NextResponse.json({ error: "A valid crop cycle and positive harvest quantity are required." }, { status: 400 });
    const harvestDate = text("harvestDate") ? validDate(text("harvestDate")) : new Date();
    if (!harvestDate) return NextResponse.json({ error: "Enter a valid harvest date." }, { status: 400 });
    const harvest = await prisma.harvestLog.create({ data: { cropCycleId: cycle.id, quantity, unit: text("unit") || "kg", harvestDate, quality: text("quality") || null, notes: text("notes") || null, createdBy: user.id } });
    await recordAudit(user.id, "create", "harvest", harvest.id, { quantity, unit: harvest.unit });
    return NextResponse.json({ harvest }, { status: 201 });
  }
  if (resource === "weather") {
    if (!farmId) return NextResponse.json({ error: "Farm is required." }, { status: 400 });
    const recordedAt = text("recordedAt") ? validDate(text("recordedAt")) : new Date();
    if (!recordedAt) return NextResponse.json({ error: "Enter a valid weather observation date." }, { status: 400 });
    const weather = await prisma.weatherLog.create({ data: { farmId, temperature: number("temperature"), humidity: number("humidity"), rainfall: number("rainfall"), windSpeed: number("windSpeed"), conditions: text("conditions") || null, recordedAt } });
    await recordAudit(user.id, "create", "weather", weather.id, { farmId });
    return NextResponse.json({ weather }, { status: 201 });
  }
  if (resource === "inventory-logs") {
    const item = await prisma.inventory.findFirst({ where: { id: text("inventoryId"), farmId: { in: farmIds } } });
    const quantity = number("quantity");
    if (!item || quantity == null || quantity === 0) return NextResponse.json({ error: "A valid inventory item and non-zero quantity are required." }, { status: 400 });
    let log;
    try {
      log = await prisma.$transaction(async (tx) => {
        const updated = await tx.inventory.updateMany({ where: { id: item.id, ...(quantity < 0 ? { quantity: { gte: Math.abs(quantity) } } : {}) }, data: { quantity: { increment: quantity } } });
        if (updated.count !== 1) throw new Error("INSUFFICIENT_STOCK");
        return tx.inventoryLog.create({ data: { inventoryId: item.id, userId: user.id, quantity, unit: item.unit, type: text("type") || "adjustment", reference: text("reference") || null } });
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") return NextResponse.json({ error: "Stock cannot be reduced below zero." }, { status: 409 });
      throw error;
    }
    await recordAudit(user.id, "inventory-movement", "inventory", item.id, { quantity, type: log.type });
    return NextResponse.json({ log }, { status: 201 });
  }
  if (resource === "attendance") {
    const targetUserId = text("userId") || user.id;
    const target = await prisma.user.findFirst({ where: { id: targetUserId, ...(user.organizationId ? { organizationId: user.organizationId } : {}) } });
    if (!target) return NextResponse.json({ error: "Team member not found." }, { status: 404 });
    if (targetUserId !== user.id) { const gate = await requirePermission("canManageUsers"); if (gate.error) return gate.error; }
    const date = text("date") ? new Date(text("date")) : new Date();
    const attendance = await prisma.attendance.upsert({ where: { userId_date: { userId: targetUserId, date } }, update: { status: text("status") || "present", checkIn: text("checkIn") ? new Date(text("checkIn")) : null, checkOut: text("checkOut") ? new Date(text("checkOut")) : null, notes: text("notes") || null }, create: { userId: targetUserId, date, status: text("status") || "present", checkIn: text("checkIn") ? new Date(text("checkIn")) : null, checkOut: text("checkOut") ? new Date(text("checkOut")) : null, notes: text("notes") || null } });
    await recordAudit(user.id, "attendance", "attendance", attendance.id, { userId: targetUserId, status: attendance.status });
    return NextResponse.json({ attendance }, { status: 201 });
  }
  return NextResponse.json({ error: "Audit records are created automatically and cannot be added manually." }, { status: 405 });
}

export async function PATCH(request: Request) {
  const c = await context(request);
  if ("error" in c) return c.error;
  const { user, resource, url } = c;
  const id = url.searchParams.get("id");
  if (!id || resource === "audit" || resource === "inventory-logs") return NextResponse.json({ error: "This record cannot be edited here." }, { status: 400 });
  const body = await request.json() as Record<string, unknown>;
  const text = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
  const farmIds = await permittedFarmIds(user);
  if (resource !== "attendance") { const gate = await requirePermission(resource === "weather" || resource === "fields" ? "canManageFarms" : "canManageCrops"); if (gate.error) return gate.error; }
  if (resource === "fields") {
    const row = await prisma.field.findFirst({ where: { id, farmId: { in: farmIds } } }); if (!row) return NextResponse.json({ error: "Plot not found." }, { status: 404 });
    const field = await prisma.field.update({ where: { id }, data: { name: text("name") || undefined, status: text("status") || undefined, soilType: body.soilType === undefined ? undefined : text("soilType") || null, irrigationStatus: typeof body.irrigationStatus === "boolean" ? body.irrigationStatus : undefined } });
    await recordAudit(user.id, "update", "field", id); return NextResponse.json({ field });
  }
  if (resource === "activities") {
    const row = await prisma.activity.findFirst({ where: { id, field: { farmId: { in: farmIds } } } }); if (!row) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    const activity = await prisma.activity.update({ where: { id }, data: { status: text("status") || undefined, title: text("title") || undefined, description: body.description === undefined ? undefined : text("description") || null, completedDate: text("status") === "completed" ? new Date() : undefined } });
    await recordAudit(user.id, "update", "activity", id); return NextResponse.json({ activity });
  }
  if (resource === "pests") {
    const row = await prisma.pestReport.findFirst({ where: { id, cropCycle: { field: { farmId: { in: farmIds } } } } }); if (!row) return NextResponse.json({ error: "Pest report not found." }, { status: 404 });
    const pest = await prisma.pestReport.update({ where: { id }, data: { status: text("status") || undefined, treatment: body.treatment === undefined ? undefined : text("treatment") || null, severity: text("severity") || undefined } });
    await recordAudit(user.id, "update", "pest-report", id); return NextResponse.json({ pest });
  }
  if (resource === "harvests") {
    const row = await prisma.harvestLog.findFirst({ where: { id, cropCycle: { field: { farmId: { in: farmIds } } } } }); if (!row) return NextResponse.json({ error: "Harvest log not found." }, { status: 404 });
    const quantity = typeof body.quantity === "number" && body.quantity > 0 ? body.quantity : undefined;
    const harvest = await prisma.harvestLog.update({ where: { id }, data: { quantity, unit: text("unit") || undefined, quality: body.quality === undefined ? undefined : text("quality") || null, notes: body.notes === undefined ? undefined : text("notes") || null } });
    await recordAudit(user.id, "update", "harvest", id); return NextResponse.json({ harvest });
  }
  if (resource === "weather") {
    const row = await prisma.weatherLog.findFirst({ where: { id, farmId: { in: farmIds } } }); if (!row) return NextResponse.json({ error: "Weather log not found." }, { status: 404 });
    const weather = await prisma.weatherLog.update({ where: { id }, data: { conditions: body.conditions === undefined ? undefined : text("conditions") || null } });
    await recordAudit(user.id, "update", "weather", id); return NextResponse.json({ weather });
  }
  const row = await prisma.attendance.findFirst({ where: { id, ...(user.organizationId ? { user: { organizationId: user.organizationId } } : { userId: user.id }) } }); if (!row) return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
  if (row.userId !== user.id) { const gate = await requirePermission("canManageUsers"); if (gate.error) return gate.error; }
  const attendance = await prisma.attendance.update({ where: { id }, data: { status: text("status") || undefined, notes: body.notes === undefined ? undefined : text("notes") || null } });
  await recordAudit(user.id, "update", "attendance", id); return NextResponse.json({ attendance });
}

export async function DELETE(request: Request) {
  const rateLimited = enforceRateLimit(request, "operations-delete", 60, 60 * 1000);
  if (rateLimited) return rateLimited;
  const c = await context(request);
  if ("error" in c) return c.error;
  const { user, resource, url } = c;
  const id = url.searchParams.get("id");
  if (!id || resource === "audit") return NextResponse.json({ error: "This record cannot be removed." }, { status: 400 });
  const farmIds = await permittedFarmIds(user);
  if (resource === "inventory-logs") {
    if (!canRecordInventory(user.role)) return NextResponse.json({ error: "You do not have permission to reverse stock movements." }, { status: 403 });
    const log = await prisma.inventoryLog.findFirst({ where: { id, reversedAt: null, inventory: { farmId: { in: farmIds } } } });
    if (!log) return NextResponse.json({ error: "Stock movement was not found or was already reversed." }, { status: 404 });
    const reversalQuantity = -log.quantity;
    try {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.inventory.updateMany({ where: { id: log.inventoryId, ...(reversalQuantity < 0 ? { quantity: { gte: Math.abs(reversalQuantity) } } : {}) }, data: { quantity: { increment: reversalQuantity } } });
        if (updated.count !== 1) throw new Error("INSUFFICIENT_STOCK");
        await tx.inventoryLog.create({ data: { inventoryId: log.inventoryId, userId: user.id, quantity: reversalQuantity, unit: log.unit, type: "reversal", reference: `Reversal of ${log.id}` } });
        await tx.inventoryLog.update({ where: { id: log.id }, data: { reversedAt: new Date() } });
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") return NextResponse.json({ error: "This reversal would make stock negative." }, { status: 409 });
      throw error;
    }
    await recordAudit(user.id, "reverse", "inventory-movement", id); return NextResponse.json({ message: "Stock movement reversed and retained in the audit trail." });
  }
  const gate = await requirePermission(resource === "attendance" ? "canManageUsers" : resource === "weather" || resource === "fields" ? "canManageFarms" : "canManageCrops"); if (gate.error) return gate.error;
  if (resource === "fields") { const row = await prisma.field.findFirst({ where: { id, farmId: { in: farmIds } } }); if (!row) return NextResponse.json({ error: "Plot not found." }, { status: 404 }); await prisma.field.delete({ where: { id } }); }
  else if (resource === "activities") { const row = await prisma.activity.findFirst({ where: { id, field: { farmId: { in: farmIds } } } }); if (!row) return NextResponse.json({ error: "Activity not found." }, { status: 404 }); await prisma.activity.delete({ where: { id } }); }
  else if (resource === "pests") { const row = await prisma.pestReport.findFirst({ where: { id, cropCycle: { field: { farmId: { in: farmIds } } } } }); if (!row) return NextResponse.json({ error: "Pest report not found." }, { status: 404 }); await prisma.pestReport.delete({ where: { id } }); }
  else if (resource === "harvests") { const row = await prisma.harvestLog.findFirst({ where: { id, cropCycle: { field: { farmId: { in: farmIds } } } } }); if (!row) return NextResponse.json({ error: "Harvest log not found." }, { status: 404 }); await prisma.harvestLog.delete({ where: { id } }); }
  else if (resource === "weather") { const row = await prisma.weatherLog.findFirst({ where: { id, farmId: { in: farmIds } } }); if (!row) return NextResponse.json({ error: "Weather log not found." }, { status: 404 }); await prisma.weatherLog.delete({ where: { id } }); }
  else { const row = await prisma.attendance.findFirst({ where: { id, ...(user.organizationId ? { user: { organizationId: user.organizationId } } : { userId: user.id }) } }); if (!row) return NextResponse.json({ error: "Attendance record not found." }, { status: 404 }); await prisma.attendance.delete({ where: { id } }); }
  await recordAudit(user.id, "delete", resource, id); return NextResponse.json({ message: "Record removed." });
}
