"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { usePermissions } from "../../../hooks/usePermissions";
import type { CropListItem } from "../../../lib/types";
import { Button } from "../../../components/Button";

const growthStages = [
  "PLANNING",
  "PLANTED",
  "GERMINATION",
  "VEGETATIVE",
  "FLOWERING",
  "FRUITING",
  "MATURING",
  "HARVEST_READY",
  "HARVESTED",
  "POST_HARVEST",
];

function isEmpty(value: string) {
  return !value || value === "—";
}

function toInputDate(value: string) {
  if (isEmpty(value)) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function parseArea(value: string) {
  if (isEmpty(value)) return "";
  const match = value.match(/[\d.]+/);
  return match?.[0] ?? "";
}

export default function CropDetailsPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const { can } = usePermissions();
  const canEdit = can("canManageCrops");
  const [crop, setCrop] = useState<CropListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    variety: "",
    growthStage: "PLANNING",
    plantingDate: "",
    expectedHarvestDate: "",
    area: "",
    notes: "",
  });

  async function loadCrop() {
    const response = await fetch(`/api/crops/${id}`);
    const data = (await response.json()) as { crop?: CropListItem; error?: string };
    if (!data.crop) {
      setMissing(true);
      return;
    }
    setCrop(data.crop);
    const stageRaw = isEmpty(data.crop.growthStage)
      ? "PLANNING"
      : data.crop.growthStage.replace(/\s+/g, "_").toUpperCase();
    setForm({
      variety: isEmpty(data.crop.variety) ? "" : data.crop.variety,
      growthStage: growthStages.includes(stageRaw) ? stageRaw : "PLANNING",
      plantingDate: toInputDate(data.crop.plantingDate),
      expectedHarvestDate: toInputDate(data.crop.harvestWindow),
      area: parseArea(data.crop.area),
      notes: isEmpty(data.crop.nextAction) ? "" : data.crop.nextAction,
    });
  }

  useEffect(() => {
    if (!id) return;
    loadCrop().finally(() => setLoading(false));
  }, [id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const varietyResponse = await fetch(`/api/crops/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variety: form.variety }),
      });
      if (!varietyResponse.ok) {
        throw new Error("Unable to update crop details.");
      }

      const cycleResponse = await fetch(`/api/crops/${id}/cycle`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          growthStage: form.growthStage,
          plantingDate: form.plantingDate || undefined,
          expectedHarvestDate: form.expectedHarvestDate || undefined,
          area: form.area ? Number(form.area) : undefined,
          notes: form.notes,
        }),
      });
      const cycleData = (await cycleResponse.json()) as { error?: string };
      if (!cycleResponse.ok) {
        throw new Error(cycleData.error ?? "Unable to update crop tracking.");
      }

      await loadCrop();
      setEditing(false);
      setMessage("Crop tracking updated.");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="form-hint">Loading crop…</p>;
  }

  if (missing || !crop) {
    return (
      <div className="empty-state">
        Crop not found. <Link href="/crops">Back to crops</Link>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="section">
        <Link className="back-link" href="/crops">
          Back to crops
        </Link>
        <div className="section-header">
          <div>
            <h1>{crop.name}</h1>
            <p>
              {crop.variety} · {crop.farm}
            </p>
          </div>
          {canEdit ? (
            <Button variant="primary" type="button" onClick={() => setEditing((value) => !value)}>
              {editing ? "Cancel edit" : "Edit tracking"}
            </Button>
          ) : null}
        </div>
      </section>

      {editing && canEdit ? (
        <section className="section">
          <form className="farm-form" onSubmit={handleSave}>
            <div className="form-grid">
              <label>
                Variety
                <input
                  value={form.variety}
                  onChange={(event) => setForm({ ...form, variety: event.target.value })}
                  placeholder="Crop variety"
                />
              </label>
              <label>
                Growth stage
                <select
                  value={form.growthStage}
                  onChange={(event) => setForm({ ...form, growthStage: event.target.value })}
                >
                  {growthStages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Area (hectares)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.area}
                  onChange={(event) => setForm({ ...form, area: event.target.value })}
                  placeholder="e.g. 2.5"
                />
              </label>
              <label>
                Planting date
                <input
                  type="date"
                  value={form.plantingDate}
                  onChange={(event) => setForm({ ...form, plantingDate: event.target.value })}
                />
              </label>
              <label>
                Expected harvest date
                <input
                  type="date"
                  value={form.expectedHarvestDate}
                  onChange={(event) => setForm({ ...form, expectedHarvestDate: event.target.value })}
                />
              </label>
              <label className="full-width">
                Notes / next action
                <textarea
                  value={form.notes}
                  onChange={(event) => setForm({ ...form, notes: event.target.value })}
                  placeholder="Irrigation schedule, pest watch, etc."
                  rows={3}
                />
              </label>
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save tracking details"}
            </Button>
          </form>
        </section>
      ) : (
        <section className="section">
          <div className="detail-grid">
            <div className="detail-card">
              <span>Growth stage</span>
              <strong>{crop.growthStage}</strong>
            </div>
            <div className="detail-card">
              <span>Area</span>
              <strong>{crop.area}</strong>
            </div>
            <div className="detail-card">
              <span>Planted</span>
              <strong>{crop.plantingDate}</strong>
            </div>
            <div className="detail-card">
              <span>Harvest window</span>
              <strong>{crop.harvestWindow}</strong>
            </div>
            <div className="detail-card">
              <span>Health</span>
              <strong>{crop.health}</strong>
            </div>
            <div className="detail-card">
              <span>Notes</span>
              <strong>{crop.nextAction}</strong>
            </div>
          </div>
          {canEdit && (isEmpty(crop.plantingDate) || isEmpty(crop.growthStage) || isEmpty(crop.area)) ? (
            <p className="form-hint">Some tracking fields are empty. Click Edit tracking to complete the crop cycle.</p>
          ) : null}
        </section>
      )}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
