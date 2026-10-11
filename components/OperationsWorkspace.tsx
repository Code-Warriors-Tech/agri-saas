"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { useAuth } from "./AuthProvider";
import { usePermissions } from "../hooks/usePermissions";

type Farm = { id: string; name: string };
type Crop = { id: string; name: string; farm: string };
type Inventory = { id: string; name: string; farm: string; quantity: string; unit: string };
type Tab = "fields" | "activities" | "pests" | "harvests" | "attendance" | "weather" | "inventory-logs" | "audit";

const tabs: { id: Tab; label: string }[] = [
  { id: "fields", label: "Plots" }, { id: "activities", label: "Crop activities" },
  { id: "pests", label: "Pest reports" }, { id: "harvests", label: "Harvest logs" },
  { id: "attendance", label: "Attendance" }, { id: "weather", label: "Weather" },
  { id: "inventory-logs", label: "Stock movements" }, { id: "audit", label: "Audit trail" },
];

function today() { return new Date().toISOString().slice(0, 10); }
function asArray(data: Record<string, unknown>, key: string) { return (Array.isArray(data[key]) ? data[key] : []) as Record<string, unknown>[]; }
function show(value: unknown) { return value == null || value === "" ? "—" : String(value); }

export function OperationsWorkspace({ initialFarmId = "" }: { initialFarmId?: string }) {
  const { user } = useAuth();
  const { can } = usePermissions();
  const [tab, setTab] = useState<Tab>("fields");
  const [farmId, setFarmId] = useState(initialFarmId);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [fields, setFields] = useState<Record<string, unknown>[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<Record<string, string>>({ date: today(), status: "pending", unit: "kg", quantity: "", type: "adjustment" });

  const canWrite = tab === "audit" ? false : tab === "attendance" ? true : tab === "inventory-logs" ? can("canRecordInventory") || can("canManageInventory") : can("canManageCrops");
  const selectedCrop = crops.find((crop) => crop.id === form.cropId);

  const loadReferences = useCallback(async () => {
    const [farmRes, cropRes, inventoryRes] = await Promise.all([fetch("/api/farms"), fetch("/api/crops"), fetch("/api/inventory")]);
    const farmData = await farmRes.json() as { farms?: Farm[] };
    const cropData = await cropRes.json() as { crops?: { id: string; name: string; farm: string }[] };
    const inventoryData = await inventoryRes.json() as { inventory?: Inventory[] };
    setFarms(farmData.farms ?? []); setCrops(cropData.crops ?? []); setInventory(inventoryData.inventory ?? []);
    if (!farmId && farmData.farms?.[0]) setFarmId(farmData.farms[0].id);
  }, [farmId]);

  const loadRows = useCallback(async () => {
    const params = new URLSearchParams({ resource: tab });
    if (farmId && !["attendance", "audit"].includes(tab)) params.set("farmId", farmId);
    const response = await fetch(`/api/operations?${params}`);
    const data = await response.json() as Record<string, unknown>;
    const key = tab === "inventory-logs" ? "logs" : tab;
    setRows(asArray(data, key));
    if (tab === "fields") setFields(asArray(data, "fields"));
  }, [tab, farmId]);

  useEffect(() => { loadReferences().finally(() => setLoading(false)); }, [loadReferences]);
  useEffect(() => { if (farmId || ["attendance", "audit"].includes(tab)) loadRows(); }, [loadRows, farmId, tab]);
  useEffect(() => { setError(""); setNotice(""); setForm({ date: today(), status: "pending", unit: "kg", quantity: "", type: "adjustment" }); }, [tab]);

  const farmFields = useMemo(() => fields.filter((field) => !farmId || field.farmId === farmId), [fields, farmId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const body: Record<string, unknown> = { ...form };
    if (farmId) body.farmId = farmId;
    if (tab === "fields") body.area = form.area ? Number(form.area) : undefined;
    if (tab === "pests") { body.cropCycleId = form.cropCycleId; body.affectedArea = form.affectedArea ? Number(form.affectedArea) : undefined; }
    if (tab === "harvests") { body.cropCycleId = form.cropCycleId; body.quantity = Number(form.quantity); body.harvestDate = form.date; }
    if (tab === "activities") { body.scheduledDate = form.date; }
    if (tab === "weather") { for (const key of ["temperature", "humidity", "rainfall", "windSpeed"]) body[key] = form[key] ? Number(form[key]) : undefined; body.recordedAt = form.date; }
    if (tab === "inventory-logs") { body.quantity = Number(form.quantity); }
    if (tab === "attendance") { body.userId = user?.id; body.date = form.date; }
    const response = await fetch(`/api/operations?resource=${tab}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json() as { error?: string };
    if (!response.ok) { setError(data.error ?? "Could not save this record."); return; }
    setNotice("Saved successfully."); setForm({ date: today(), status: "pending", unit: "kg", quantity: "", type: "adjustment" });
    await Promise.all([loadRows(), loadReferences()]);
  }

  async function removeRecord(id: string) {
    if (!window.confirm("Remove this record? This cannot be undone.")) return;
    setError(""); setNotice("");
    const response = await fetch(`/api/operations?resource=${tab}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await response.json() as { error?: string; message?: string };
    if (!response.ok) { setError(data.error ?? "Could not remove this record."); return; }
    setNotice(data.message ?? "Record removed."); await Promise.all([loadRows(), loadReferences()]);
  }

  function cropCycleOptions() {
    return crops.map((crop) => <option key={crop.id} value={crop.id}>{crop.name} — {crop.farm}</option>);
  }
  // Crop IDs are resolved server-side through the selected crop's current cycle. This avoids exposing cross-farm IDs in the UI.
  function Input({ name, label, type = "text", required = false, options }: { name: string; label: string; type?: string; required?: boolean; options?: { value: string; label: string }[] }) {
    return <label>{label}{options ? <select required={required} value={form[name] ?? ""} onChange={(e) => setForm({ ...form, [name]: e.target.value })}><option value="">Select…</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input required={required} type={type} value={form[name] ?? ""} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />}</label>;
  }

  function renderForm() {
    if (!canWrite) return null;
    if (tab === "fields") return <><Input name="name" label="Plot name" required /><Input name="area" label="Area (hectares)" type="number" /><Input name="soilType" label="Soil type" /><Input name="status" label="Status" options={[{ value: "available", label: "Available" }, { value: "planted", label: "Planted" }, { value: "fallow", label: "Fallow" }, { value: "maintenance", label: "Maintenance" }]} /></>;
    if (tab === "activities") return <><Input name="fieldId" label="Plot" required options={farmFields.map((field) => ({ value: String(field.id), label: String(field.name) }))} /><Input name="title" label="Activity" required /><Input name="type" label="Type" /><Input name="date" label="Scheduled date" type="date" /><Input name="status" label="Status" options={[{ value: "pending", label: "Pending" }, { value: "in_progress", label: "In progress" }, { value: "completed", label: "Completed" }]} /></>;
    if (tab === "pests") return <><Input name="cropCycleId" label="Crop" required options={crops.map((crop) => ({ value: crop.id, label: `${crop.name} — ${crop.farm}` }))} /><Input name="name" label="Pest/disease name" required /><Input name="pestType" label="Report type" options={[{ value: "pest", label: "Pest" }, { value: "disease", label: "Disease" }, { value: "weed", label: "Weed" }]} /><Input name="severity" label="Severity" options={[{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }, { value: "critical", label: "Critical" }]} /><Input name="treatment" label="Treatment" /></>;
    if (tab === "harvests") return <><Input name="cropCycleId" label="Crop" required options={crops.map((crop) => ({ value: crop.id, label: `${crop.name} — ${crop.farm}` }))} /><Input name="quantity" label="Quantity" type="number" required /><Input name="unit" label="Unit" /><Input name="date" label="Harvest date" type="date" /><Input name="quality" label="Quality" /></>;
    if (tab === "attendance") return <><Input name="date" label="Date" type="date" /><Input name="status" label="Status" options={[{ value: "present", label: "Present" }, { value: "absent", label: "Absent" }, { value: "late", label: "Late" }, { value: "leave", label: "Leave" }]} /><Input name="checkIn" label="Check in" type="datetime-local" /><Input name="checkOut" label="Check out" type="datetime-local" /></>;
    if (tab === "weather") return <><Input name="date" label="Recorded at" type="datetime-local" /><Input name="conditions" label="Conditions" /><Input name="temperature" label="Temperature °C" type="number" /><Input name="humidity" label="Humidity %" type="number" /><Input name="rainfall" label="Rainfall mm" type="number" /><Input name="windSpeed" label="Wind km/h" type="number" /></>;
    return <><Input name="inventoryId" label="Inventory item" required options={inventory.filter((item) => !farmId || item.farm === farms.find((farm) => farm.id === farmId)?.name).map((item) => ({ value: item.id, label: `${item.name} (${item.quantity} ${item.unit})` }))} /><Input name="quantity" label="Change (+ add / − use)" type="number" required /><Input name="type" label="Movement type" options={[{ value: "purchase", label: "Purchase" }, { value: "usage", label: "Usage" }, { value: "wastage", label: "Wastage / spoilage" }, { value: "adjustment", label: "Adjustment" }, { value: "transfer", label: "Transfer" }]} /><Input name="reference" label="Reference/note" /></>;
  }

  const columns: { key: string; label: string; render?: (row: Record<string, unknown>) => ReactNode }[] = tab === "fields" ? [{ key: "name", label: "Plot" }, { key: "area", label: "Area" }, { key: "status", label: "Status" }]
    : tab === "activities" ? [{ key: "title", label: "Activity" }, { key: "type", label: "Type" }, { key: "status", label: "Status" }, { key: "scheduledDate", label: "Scheduled" }]
    : tab === "pests" ? [{ key: "name", label: "Report" }, { key: "pestType", label: "Type" }, { key: "severity", label: "Severity" }, { key: "status", label: "Status" }]
    : tab === "harvests" ? [{ key: "quantity", label: "Quantity" }, { key: "unit", label: "Unit" }, { key: "quality", label: "Quality" }, { key: "harvestDate", label: "Date" }]
    : tab === "attendance" ? [{ key: "date", label: "Date" }, { key: "status", label: "Status" }, { key: "checkIn", label: "Check in" }, { key: "checkOut", label: "Check out" }]
    : tab === "weather" ? [{ key: "conditions", label: "Conditions" }, { key: "temperature", label: "°C" }, { key: "humidity", label: "Humidity" }, { key: "recordedAt", label: "Recorded" }]
    : tab === "inventory-logs" ? [{ key: "type", label: "Type" }, { key: "quantity", label: "Change" }, { key: "unit", label: "Unit" }, { key: "reference", label: "Reference" }]
    : [{ key: "action", label: "Action" }, { key: "resource", label: "Resource" }, { key: "createdAt", label: "When" }];
  if (canWrite && tab !== "audit") columns.push({ key: "actions", label: "Actions", render: (row) => <Button type="button" variant="table" onClick={() => removeRecord(String(row.id))}>Remove</Button> });

  if (loading) return <p className="form-hint">Loading operations…</p>;
  return <div className="page"><div className="page-header"><div><h1>Operations workspace</h1><p>Record and review the day-to-day work behind each farm.</p></div></div>
    <div className="section-toolbar"><label>Farm <select value={farmId} onChange={(e) => setFarmId(e.target.value)}>{farms.map((farm) => <option key={farm.id} value={farm.id}>{farm.name}</option>)}</select></label></div>
    <div className="quick-actions">{tabs.map((item) => <Button key={item.id} type="button" variant={tab === item.id ? "primary" : "secondary"} onClick={() => setTab(item.id)}>{item.label}</Button>)}</div>
    {tab !== "audit" ? <section className="section"><h2>Add {tabs.find((item) => item.id === tab)?.label.toLowerCase()}</h2><form className="farm-form" onSubmit={submit}><div className="form-grid">{renderForm()}</div>{error ? <p className="form-error">{error}</p> : null}{notice ? <p className="form-success">{notice}</p> : null}{canWrite ? <Button variant="primary" type="submit">Save record</Button> : null}</form></section> : null}
    <section className="section"><h2>{tabs.find((item) => item.id === tab)?.label}</h2>{error && tab === "audit" ? <p className="form-error">{error}</p> : null}{notice && tab === "audit" ? <p className="form-success">{notice}</p> : null}<DataList rows={rows} rowKey={(row) => String(row.id)} emptyMessage="No records yet." columns={columns} /></section>
  </div>;
}
