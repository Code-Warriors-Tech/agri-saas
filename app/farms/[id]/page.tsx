"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { LivestockManager } from "../../../components/LivestockManager";
import { ReadOnlyBanner } from "../../../components/ReadOnlyBanner";
import { Button } from "../../../components/Button";
import { useLanguage } from "../../../components/LanguageSelector";
import { usePermissions } from "../../../hooks/usePermissions";
import { useAuth } from "../../../components/AuthProvider";
import type { CropListItem, FarmListItem } from "../../../lib/types";

function isEmpty(value: string | undefined) {
  return !value || value === "—";
}

function parseArea(value: string | undefined) {
  if (isEmpty(value)) return "";
  const match = value?.match(/[\d.]+/);
  return match?.[0] ?? "";
}

export default function FarmDetailsPage() {
  const { t } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const { can } = usePermissions();
  const { user } = useAuth();
  const canEdit = can("canManageFarms");
  const canDelete = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const [farm, setFarm] = useState<FarmListItem | null>(null);
  const [crops, setCrops] = useState<CropListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ totalArea: "", soilType: "" });

  const loadFarm = useCallback(async () => {
    const [farmResponse, cropResponse] = await Promise.all([
      fetch(`/api/farms/${id}`),
      fetch(`/api/crops?farmId=${id}`),
    ]);
    const farmData = (await farmResponse.json()) as { farm?: FarmListItem };
    const cropData = (await cropResponse.json()) as { crops?: CropListItem[] };

    if (!farmData.farm) {
      setMissing(true);
      return;
    }

    setFarm(farmData.farm);
    setCrops(cropData.crops ?? []);
    setForm({
      totalArea: parseArea(farmData.farm.area),
      soilType: isEmpty(farmData.farm.soilType) ? "" : (farmData.farm.soilType ?? ""),
    });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    loadFarm().finally(() => setLoading(false));
  }, [id, loadFarm]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/farms/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalArea: form.totalArea ? Number(form.totalArea) : null,
          soilType: form.soilType.trim() || null,
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("farms.detail.errors.updateDetails"));
      }

      await loadFarm();
      setEditing(false);
      setMessage(t("farms.detail.detailsUpdated"));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("farms.detail.errors.save"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Remove ${farm?.name}? This will permanently remove the farm and its linked operational records.`)) {
      return;
    }
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/farms/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to remove this farm.");
      router.replace("/farms");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to remove this farm.");
      setDeleting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("farms.detail.loading")}</p>;
  }

  if (missing || !farm) {
    return (
      <div className="empty-state">
        {t("farms.detail.notFound")}{" "}
        <Link href="/farms">{t("farms.detail.back")}</Link>
      </div>
    );
  }

  return (
    <div>
      <ReadOnlyBanner />

      <section className="section farm-detail-hero">
        <div>
          <Link className="back-link" href="/farms">
            {t("farms.detail.back")}
          </Link>
          <h1>{farm.name}</h1>
          <p>
            {farm.region} · {farm.manager ?? t("farms.detail.unassigned")}
          </p>
        </div>
        <span className={`status-pill ${farm.status === "active" ? "healthy" : "attention"}`}>{farm.status}</span>
      </section>

      <section className="section">
        <div className="section-header">
          <div><h2>Farm operations</h2><p>Manage plots, weather entries, stock movements, and field work for this farm.</p></div>
          <Link className="widget-link" href={`/operations?farmId=${id}`}>Open operations workspace</Link>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2>{t("farms.detail.overview")}</h2>
          </div>
          <div className="table-actions">
            {canEdit ? (
              <Button variant="primary" type="button" onClick={() => setEditing((value) => !value)}>
                {editing ? t("farms.detail.cancelEdit") : t("farms.detail.editDetails")}
              </Button>
            ) : null}
            {canDelete ? <Button variant="table" type="button" disabled={deleting} onClick={handleDelete}>{deleting ? "Removing…" : "Remove farm"}</Button> : null}
          </div>
        </div>

        {editing && canEdit ? (
          <form className="farm-form" onSubmit={handleSave}>
            <div className="form-grid">
              <label>
                {t("farms.detail.totalArea")}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.totalArea}
                  onChange={(event) => setForm({ ...form, totalArea: event.target.value })}
                  placeholder={t("farms.form.totalAreaPlaceholder")}
                />
              </label>
              <label>
                {t("farms.detail.soilType")}
                <input
                  value={form.soilType}
                  onChange={(event) => setForm({ ...form, soilType: event.target.value })}
                  placeholder={t("farms.form.soilTypePlaceholder")}
                />
              </label>
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? t("common.saving") : t("farms.detail.saveDetails")}
            </Button>
          </form>
        ) : (
          <div className="detail-grid field-meta-grid">
            <div className="detail-card">
              <span>{t("farms.detail.region")}</span>
              <strong>{farm.region}</strong>
            </div>
            <div className="detail-card">
              <span>{t("farms.detail.totalArea")}</span>
              <strong>{farm.area}</strong>
            </div>
            <div className="detail-card">
              <span>{t("farms.detail.soilType")}</span>
              <strong>{farm.soilType}</strong>
            </div>
            <div className="detail-card">
              <span>{t("farms.detail.lastUpdated")}</span>
              <strong>{farm.lastInspection}</strong>
            </div>
          </div>
        )}
        {message ? <p className="form-success">{message}</p> : null}
        {error && !editing ? <p className="form-error">{error}</p> : null}
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2>{t("farms.detail.cropsTitle")}</h2>
            <p>{t("farms.detail.cropsDesc")}</p>
          </div>
          <strong>{t("farms.detail.cropsCount", { count: crops.length })}</strong>
        </div>

        {crops.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>{t("farms.detail.cropCol")}</th>
                <th>{t("farms.detail.stageCol")}</th>
                <th>{t("farms.detail.notesCol")}</th>
              </tr>
            </thead>
            <tbody>
              {crops.map((crop) => (
                <tr key={crop.id}>
                  <td>
                    <Link className="table-link" href={`/crops/${crop.id}`}>
                      {crop.name}
                    </Link>
                  </td>
                  <td>{crop.growthStage}</td>
                  <td>{crop.nextAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">{t("farms.detail.cropsEmpty")}</div>
        )}
      </section>

      <section className="section" id="livestock">
        <div className="section-header">
          <div>
            <h2>{t("farms.detail.livestockTitle")}</h2>
            <p>{t("farms.detail.livestockDesc")}</p>
          </div>
          <Link className="widget-link" href={`/livestock?farmId=${id}`}>
            {t("common.viewAll")}
          </Link>
        </div>
        <LivestockManager farmId={id} compact />
      </section>
    </div>
  );
}
