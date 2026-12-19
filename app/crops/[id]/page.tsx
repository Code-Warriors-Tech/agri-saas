"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FiArrowLeft } from "react-icons/fi";
import { useParams } from "next/navigation";
import { usePermissions } from "../../../hooks/usePermissions";
import type { CropListItem } from "../../../lib/types";
import { Button } from "../../../components/Button";
import { useLanguage } from "../../../components/LanguageSelector";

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
  const { t } = useLanguage();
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

  const loadCrop = useCallback(async () => {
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
  }, [id]);

  useEffect(() => {
    if (!id) return;
    loadCrop().finally(() => setLoading(false));
  }, [id, loadCrop]);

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
        throw new Error(t("crops.detail.errors.updateDetails"));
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
        throw new Error(cycleData.error ?? t("crops.detail.errors.updateTracking"));
      }

      await loadCrop();
      setEditing(false);
      setMessage(t("crops.detail.trackingUpdated"));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("crops.detail.errors.save"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("crops.detail.loading")}</p>;
  }

  if (missing || !crop) {
    return (
      <div className="empty-state">
        <Link className="back-link back-link-icon" href="/crops" aria-label={t("crops.detail.back")}>
          <FiArrowLeft aria-hidden="true" />
        </Link>
        <p>{t("crops.detail.notFound")}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="section">
        <Link className="back-link back-link-icon" href="/crops" aria-label={t("crops.detail.back")}>
          <FiArrowLeft aria-hidden="true" />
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
              {editing ? t("crops.detail.cancelEdit") : t("crops.detail.editTracking")}
            </Button>
          ) : null}
        </div>
      </section>

      {editing && canEdit ? (
        <section className="section">
          <form className="farm-form" onSubmit={handleSave}>
            <div className="form-grid">
              <label>
                {t("crops.detail.variety")}
                <input
                  value={form.variety}
                  onChange={(event) => setForm({ ...form, variety: event.target.value })}
                  placeholder={t("crops.detail.varietyPlaceholder")}
                />
              </label>
              <label>
                {t("crops.detail.growthStage")}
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
                {t("crops.detail.area")}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.area}
                  onChange={(event) => setForm({ ...form, area: event.target.value })}
                  placeholder={t("crops.detail.areaPlaceholder")}
                />
              </label>
              <label>
                {t("crops.detail.plantingDate")}
                <input
                  type="date"
                  value={form.plantingDate}
                  onChange={(event) => setForm({ ...form, plantingDate: event.target.value })}
                />
              </label>
              <label>
                {t("crops.detail.harvestDate")}
                <input
                  type="date"
                  value={form.expectedHarvestDate}
                  onChange={(event) => setForm({ ...form, expectedHarvestDate: event.target.value })}
                />
              </label>
              <label className="full-width">
                {t("crops.detail.nextAction")}
                <textarea
                  value={form.notes}
                  onChange={(event) => setForm({ ...form, notes: event.target.value })}
                  placeholder={t("crops.detail.notesPlaceholder")}
                  rows={3}
                />
              </label>
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? t("common.saving") : t("crops.detail.saveTracking")}
            </Button>
          </form>
        </section>
      ) : (
        <section className="section">
          <div className="detail-grid">
            <div className="detail-card">
              <span>{t("crops.detail.growthStage")}</span>
              <strong>{crop.growthStage}</strong>
            </div>
            <div className="detail-card">
              <span>{t("crops.detail.area")}</span>
              <strong>{crop.area}</strong>
            </div>
            <div className="detail-card">
              <span>{t("crops.detail.planted")}</span>
              <strong>{crop.plantingDate}</strong>
            </div>
            <div className="detail-card">
              <span>{t("crops.detail.harvestWindow")}</span>
              <strong>{crop.harvestWindow}</strong>
            </div>
            <div className="detail-card">
              <span>{t("crops.detail.health")}</span>
              <strong>{crop.health}</strong>
            </div>
            <div className="detail-card">
              <span>{t("common.notes")}</span>
              <strong>{crop.nextAction}</strong>
            </div>
          </div>
          {canEdit && (isEmpty(crop.plantingDate) || isEmpty(crop.growthStage) || isEmpty(crop.area)) ? (
            <p className="form-hint">{t("crops.detail.incompleteHintEdit")}</p>
          ) : null}
        </section>
      )}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
