"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Button } from "./Button";

type Farm = { id: string; name: string };
type Summary = { income: number; expenses: number; net: number; loss: number; records: number };
type RecordRow = { id: string; occurredAt: string; period: string; direction: string; category: string; amount: number; description?: string | null; evidenceRef?: string | null };
type FarmProof = { farmId: string; farm: string; monitoredSince: string; crop: { trackedItems: number; recordedInputCost: number; recordedWastage: number; stockAtRiskValue: number; failedCycles: number; harvestQuantity: number; severePests: number }; livestock: { trackedItems: number; recordedInputCost: number; recordedWastage: number; stockAtRiskValue: number; deceasedHeads: number; healthRisks: number } };

const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const initialForm = { farmId: "", period: "before_agrisaas", direction: "expense", category: "feed", amount: "", occurredAt: new Date().toISOString().slice(0, 10), description: "", evidenceRef: "" };

export function ProfitabilityReport() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [before, setBefore] = useState<Summary>({ income: 0, expenses: 0, net: 0, loss: 0, records: 0 });
  const [after, setAfter] = useState<Summary>({ income: 0, expenses: 0, net: 0, loss: 0, records: 0 });
  const [improvement, setImprovement] = useState(0);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [operationalProof, setOperationalProof] = useState<FarmProof[]>([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const [profitResponse, farmResponse] = await Promise.all([fetch("/api/profitability"), fetch("/api/farms")]);
    const profit = await profitResponse.json() as { before?: Summary; after?: Summary; improvement?: number; records?: RecordRow[]; operationalProof?: FarmProof[] };
    const farmData = await farmResponse.json() as { farms?: Farm[] };
    setBefore(profit.before ?? before); setAfter(profit.after ?? after); setImprovement(profit.improvement ?? 0); setRecords(profit.records ?? []); setOperationalProof(profit.operationalProof ?? []); setFarms(farmData.farms ?? []);
  }, [before, after]);
  useEffect(() => { load(); }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const response = await fetch("/api/profitability", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, amount: Number(form.amount), occurredAt: form.occurredAt }) });
    const data = await response.json() as { error?: string };
    if (!response.ok) { setError(data.error ?? "Could not save financial evidence."); return; }
    setNotice("Financial evidence saved."); setForm(initialForm); await load();
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this financial record?")) return;
    const response = await fetch(`/api/profitability?id=${id}`, { method: "DELETE" });
    const data = await response.json() as { error?: string };
    if (!response.ok) { setError(data.error ?? "Could not remove this record."); return; }
    await load();
  }

  return <div className="page">
    <div className="page-header"><div><h1>Farm loss evidence</h1><p>Show where crop and livestock losses occur through inventory, production, and health records.</p></div></div>
    <section className="section"><p className="form-hint">This is the operational evidence behind a loss claim: every stock movement, low-stock exposure, crop failure, pest risk, harvest, livestock health risk, and death is linked to a farm record. It does not claim AgriSaaS alone caused an improvement.</p>
      {operationalProof.length === 0 ? <div className="empty-state">Add farms and record inventory to begin monitoring loss exposure.</div> : operationalProof.map((farm) => <div className="section" key={farm.farmId}>
        <div className="section-header"><div><h2>{farm.farm}</h2><p>Monitoring began {new Date(farm.monitoredSince).toLocaleDateString("en-NG")}</p></div></div>
        <div className="kpi-grid"><div className="kpi-card"><span>Crop input cost recorded</span><strong>{money.format(farm.crop.recordedInputCost)}</strong><small>{farm.crop.trackedItems} crop stock items tracked</small></div><div className="kpi-card"><span>Livestock input cost recorded</span><strong>{money.format(farm.livestock.recordedInputCost)}</strong><small>{farm.livestock.trackedItems} feed/health items tracked</small></div><div className="kpi-card"><span>Recorded inventory wastage</span><strong>{money.format(farm.crop.recordedWastage + farm.livestock.recordedWastage)}</strong><small>Stock marked as waste or spoilage</small></div><div className="kpi-card"><span>Stock value at risk</span><strong>{money.format(farm.crop.stockAtRiskValue + farm.livestock.stockAtRiskValue)}</strong><small>Below recorded minimum stock</small></div><div className="kpi-card"><span>Crop outcome evidence</span><strong>{farm.crop.harvestQuantity.toLocaleString()} harvested</strong><small>{farm.crop.failedCycles} failed cycles · {farm.crop.severePests} severe pest reports</small></div><div className="kpi-card"><span>Livestock loss evidence</span><strong>{farm.livestock.deceasedHeads} deceased</strong><small>{farm.livestock.healthRisks} heads requiring care/quarantine</small></div></div>
      </div>)}
    </section>
    <section className="section"><h2>Verified financial comparison</h2><p className="form-hint">Optional: supplement operational records with historic receipts and sales records to quantify before-and-after net results.</p>
      <div className="kpi-grid">
        <div className="kpi-card"><span>Before AgriSaaS net result</span><strong>{money.format(before.net)}</strong><small>{before.loss > 0 ? `${money.format(before.loss)} documented loss` : "No documented loss"}</small></div>
        <div className="kpi-card"><span>With AgriSaaS net result</span><strong>{money.format(after.net)}</strong><small>{after.records} supporting records</small></div>
        <div className="kpi-card"><span>Change between periods</span><strong>{money.format(improvement)}</strong><small>Based on recorded income minus expenses</small></div>
      </div>
    </section>
    <section className="section"><h2>Add financial evidence</h2><form className="farm-form" onSubmit={submit}><div className="form-grid">
      <label>Farm<select value={form.farmId} onChange={(e) => setForm({ ...form, farmId: e.target.value })}><option value="">Organization-wide</option>{farms.map((farm) => <option key={farm.id} value={farm.id}>{farm.name}</option>)}</select></label>
      <label>Period<select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })}><option value="before_agrisaas">Before AgriSaaS</option><option value="with_agrisaas">While using AgriSaaS</option></select></label>
      <label>Record type<select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}><option value="income">Income / sale</option><option value="expense">Expense / cost</option></select></label>
      <label>Category<input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. feed, fertilizer, crop sale" /></label>
      <label>Amount (₦)<input required min="1" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
      <label>Date<input required type="date" value={form.occurredAt} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} /></label>
      <label>Evidence reference<input value={form.evidenceRef} onChange={(e) => setForm({ ...form, evidenceRef: e.target.value })} placeholder="Receipt, invoice or bank reference" /></label>
      <label>Notes<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
    </div>{error ? <p className="form-error">{error}</p> : null}{notice ? <p className="form-success">{notice}</p> : null}<Button variant="primary" type="submit">Save evidence</Button></form></section>
    <section className="section"><h2>Evidence ledger</h2>{records.length === 0 ? <div className="empty-state">Add historical and current records to start the comparison.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Date</th><th>Period</th><th>Category</th><th>Income/cost</th><th>Amount</th><th>Evidence</th><th /></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td>{new Date(record.occurredAt).toLocaleDateString("en-NG")}</td><td>{record.period === "before_agrisaas" ? "Before" : "With AgriSaaS"}</td><td>{record.category}</td><td>{record.direction}</td><td>{money.format(record.amount)}</td><td>{record.evidenceRef || "—"}</td><td><Button type="button" variant="table" onClick={() => remove(record.id)}>Remove</Button></td></tr>)}</tbody></table></div>}</section>
  </div>;
}
