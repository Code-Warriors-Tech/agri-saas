"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { usePermissions } from "../hooks/usePermissions";
import { useLanguage } from "./LanguageSelector";
import {
  LIVESTOCK_HEALTH,
  LIVESTOCK_SPECIES,
  LIVESTOCK_STATUSES,
  formatLivestockHealth,
  formatLivestockSpecies,
  formatLivestockStatus,
} from "../lib/livestock";
import type { FarmListItem, LivestockListItem } from "../lib/types";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { ReadOnlyBanner } from "./ReadOnlyBanner";

type LivestockForm = {
  label: string;
  farmId: string;
  species: string;
  breed: string;
  tagId: string;
  headCount: string;
  sex: string;
  status: string;
  healthStatus: string;
  penLocation: string;
  notes: string;
};

const initialForm: LivestockForm = {
  label: "",
  farmId: "",
  species: "CATTLE",
  breed: "",
  tagId: "",
  headCount: "1",
  sex: "",
  status: "ACTIVE",
  healthStatus: "HEALTHY",
  penLocation: "",
  notes: "",
};

type LivestockManagerProps = {
  farmId?: string;
  compact?: boolean;
};

export function LivestockManager({ farmId, compact = false }: LivestockManagerProps) {
  const { can } = usePermissions();
  const { t } = useLanguage();
  const canManage = can("canManageLivestock");
  const canDelete = can("canDeleteLivestock");
  const [livestock, setLivestock] = useState<LivestockListItem[]>([]);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [summary, setSummary] = useState({ totalHeadCount: 0, needsAttention: 0 });
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadLivestock = useCallback(async () => {
    const query = farmId ? `?farmId=${encodeURIComponent(farmId)}` : "";
    const response = await fetch(`/api/livestock${query}`);
    const data = (await response.json()) as {
      livestock?: LivestockListItem[];
      summary?: { totalHeadCount: number; needsAttention: number };
    };
    setLivestock(data.livestock ?? []);
    setSummary(data.summary ?? { totalHeadCount: 0, needsAttention: 0 });
  }, [farmId]);

  useEffect(() => {
    Promise.all([
      loadLivestock(),
      canManage
        ? fetch("/api/farms")
            .then((res) => res.json())
            .then((data: { farms?: FarmListItem[] }) => setFarms(data.farms ?? []))
        : Promise.resolve(),
    ]).finally(() => setLoading(false));
  }, [loadLivestock, canManage]);

  useEffect(() => {
    if (farmId) {
      setForm((current) => ({ ...current, farmId }));
    } else if (farms[0]?.id) {
      setForm((current) => (current.farmId ? current : { ...current, farmId: farms[0].id }));
    }
  }, [farmId, farms]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/livestock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: form.label,
          farmId: form.farmId,
          species: form.species,
          breed: form.breed,
          tagId: form.tagId,
          headCount: Number.parseInt(form.headCount, 10) || 1,
          sex: form.sex,
          status: form.status,
          healthStatus: form.healthStatus,
          penLocation: form.penLocation,
          notes: form.notes,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? t("livestock.errors.registerFailed"));
      }

      await loadLivestock();
      setForm({ ...initialForm, farmId: farmId ?? farms[0]?.id ?? "" });
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("livestock.errors.registerFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemoveLivestock(item: LivestockListItem) {
    if (
      !window.confirm(t("livestock.confirmRemove", { label: item.label }))
    ) {
      return;
    }

    setError("");
    setDeletingId(item.id);

    try {
      const response = await fetch(`/api/livestock/${item.id}`, { method: "DELETE" });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("livestock.errors.removeFailed"));
      }

      await loadLivestock();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("livestock.errors.removeFailed"));
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("livestock.loading")}</p>;
  }

  return (
    <>
      <ReadOnlyBanner />

      {!compact ? (
        <div className="detail-grid field-meta-grid" style={{ marginBottom: 16 }}>
          <div className="detail-card">
            <span>{t("livestock.summary.totalHead")}</span>
            <strong>{summary.totalHeadCount}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.summary.needsAttention")}</span>
            <strong>{summary.needsAttention}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.summary.herds")}</span>
            <strong>{livestock.length}</strong>
          </div>
        </div>
      ) : null}

      {canManage ? (
        <div className="section-toolbar">
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            <FiPlus aria-hidden="true" />
            {isOpen ? t("common.closeForm") : t("livestock.register")}
          </Button>
        </div>
      ) : null}

      {isOpen && canManage ? (
        <form className="farm-form livestock-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              {t("livestock.form.label")}
              <input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder={t("livestock.form.labelPlaceholder")}
                required
              />
            </label>
            {!farmId ? (
              <label>
                {t("livestock.form.farm")}
                <select
                  value={form.farmId}
                  onChange={(e) => setForm({ ...form, farmId: e.target.value })}
                  required
                >
                  <option value="">{t("livestock.form.selectFarm")}</option>
                  {farms.map((farm) => (
                    <option key={farm.id} value={farm.id}>
                      {farm.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label>
              {t("livestock.form.species")}
              <select
                value={form.species}
                onChange={(e) => setForm({ ...form, species: e.target.value })}
              >
                {LIVESTOCK_SPECIES.map((species) => (
                  <option key={species} value={species}>
                    {formatLivestockSpecies(species)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("livestock.form.headCount")}
              <input
                type="number"
                min={1}
                value={form.headCount}
                onChange={(e) => setForm({ ...form, headCount: e.target.value })}
              />
            </label>
            <label>
              {t("livestock.form.breed")}
              <input
                value={form.breed}
                onChange={(e) => setForm({ ...form, breed: e.target.value })}
                placeholder={t("common.optional")}
              />
            </label>
            <label>
              {t("livestock.form.tagId")}
              <input
                value={form.tagId}
                onChange={(e) => setForm({ ...form, tagId: e.target.value })}
                placeholder={t("common.optional")}
              />
            </label>
            <label>
              {t("livestock.form.pen")}
              <input
                value={form.penLocation}
                onChange={(e) => setForm({ ...form, penLocation: e.target.value })}
                placeholder={t("livestock.form.penPlaceholder")}
              />
            </label>
            <label>
              {t("livestock.form.status")}
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {LIVESTOCK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatLivestockStatus(status)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("livestock.form.health")}
              <select
                value={form.healthStatus}
                onChange={(e) => setForm({ ...form, healthStatus: e.target.value })}
              >
                {LIVESTOCK_HEALTH.map((health) => (
                  <option key={health} value={health}>
                    {formatLivestockHealth(health)}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-grid-full">
              {t("common.notes")}
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : t("livestock.register")}
          </Button>
        </form>
      ) : null}

      {error && !isOpen ? <p className="form-error">{error}</p> : null}

      <DataList
        rows={livestock}
        rowKey={(item) => item.id}
        emptyMessage={
          farmId ? t("livestock.empty.farm") : t("livestock.empty.global")
        }
        columns={[
          {
            key: "label",
            label: t("livestock.table.label"),
            render: (item) => (
              <Link className="table-link" href={`/livestock/${item.id}`}>
                {item.label}
              </Link>
            ),
          },
          { key: "speciesLabel", label: t("livestock.table.species"), hideOnMobile: true },
          { key: "farm", label: t("livestock.table.farm"), hideOnMobile: compact },
          { key: "headCount", label: t("livestock.table.headCount") },
          {
            key: "healthLabel",
            label: t("livestock.table.health"),
            render: (item) => (
              <span
                className={`status-pill ${
                  item.healthStatus === "HEALTHY" ? "healthy" : "attention"
                }`}
              >
                {item.healthLabel}
              </span>
            ),
          },
          {
            key: "details",
            label: t("common.details"),
            render: (item) => (
              <>
                <Button variant="table" href={`/livestock/${item.id}`}>
                  {t("common.edit")}
                </Button>{" "}
                {canDelete ? (
                  <Button
                    variant="table"
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleRemoveLivestock(item)}
                  >
                    {deletingId === item.id ? t("common.removing") : t("common.remove")}
                  </Button>
                ) : null}
              </>
            ),
          },
        ]}
      />
    </>
  );
}
