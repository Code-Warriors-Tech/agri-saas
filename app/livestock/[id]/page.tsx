"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "../../../components/Button";
import { DataList } from "../../../components/DataList";
import { ReadOnlyBanner } from "../../../components/ReadOnlyBanner";
import { useLanguage } from "../../../components/LanguageSelector";
import { usePermissions } from "../../../hooks/usePermissions";
import {
  LIVESTOCK_RECORD_TYPES,
  formatLivestockSpecies,
  formatLivestockStatus,
} from "../../../lib/livestock";
import type { LivestockDetail } from "../../../lib/types";

export default function LivestockDetailPage() {
  const { t } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const { can } = usePermissions();
  const canManage = can("canManageLivestock");
  const canDelete = can("canDeleteLivestock");
  const [livestock, setLivestock] = useState<LivestockDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [recordTitle, setRecordTitle] = useState("");
  const [recordType, setRecordType] = useState("health_check");
  const [recordNotes, setRecordNotes] = useState("");
  const [recordWeight, setRecordWeight] = useState("");
  const [recordError, setRecordError] = useState("");
  const [isSavingRecord, setIsSavingRecord] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const loadDetail = useCallback(async () => {
    const response = await fetch(`/api/livestock/${id}`);
    const data = (await response.json()) as { livestock?: LivestockDetail; error?: string };
    if (!data.livestock) {
      setMissing(true);
      return;
    }
    setLivestock(data.livestock);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    loadDetail().finally(() => setLoading(false));
  }, [id, loadDetail]);

  async function handleAddRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRecordError("");
    setIsSavingRecord(true);

    try {
      const response = await fetch(`/api/livestock/${id}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: recordType,
          title: recordTitle,
          notes: recordNotes,
          weightKg:
            recordType === "weight" && recordWeight
              ? Number.parseFloat(recordWeight)
              : undefined,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? t("livestock.detail.errors.addRecord"));
      }

      setRecordTitle("");
      setRecordNotes("");
      setRecordWeight("");
      await loadDetail();
    } catch (caughtError) {
      setRecordError(
        caughtError instanceof Error ? caughtError.message : t("livestock.detail.errors.addRecord"),
      );
    } finally {
      setIsSavingRecord(false);
    }
  }

  async function handleRemoveLivestock() {
    if (!window.confirm(t("livestock.confirmRemove", { label: livestock?.label ?? "" }))) {
      return;
    }

    setRemoveError("");
    setIsRemoving(true);

    try {
      const response = await fetch(`/api/livestock/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("livestock.errors.removeFailed"));
      }

      router.push("/livestock");
    } catch (caughtError) {
      setRemoveError(
        caughtError instanceof Error ? caughtError.message : t("livestock.errors.removeFailed"),
      );
    } finally {
      setIsRemoving(false);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("livestock.loading")}</p>;
  }

  if (missing || !livestock) {
    return (
      <div className="empty-state">
        {t("livestock.detail.notFound")}{" "}
        <Link href="/livestock">{t("livestock.detail.back")}</Link>
      </div>
    );
  }

  const healthClass =
    livestock.healthStatus === "HEALTHY" ? "healthy" : "attention";

  const headLabel =
    livestock.headCount === 1 ? t("livestock.headSingular") : t("livestock.headPlural");

  return (
    <div className="page">
      <section className="section farm-detail-hero">
        <div>
          <Link className="back-link" href="/livestock">
            {t("livestock.detail.back")}
          </Link>
          <h1>{livestock.label}</h1>
          <p>
            {formatLivestockSpecies(livestock.species)} · {livestock.farm} · {livestock.headCount}{" "}
            {headLabel}
          </p>
        </div>
        <div className="section-toolbar">
          <span className={`status-pill ${healthClass}`}>{livestock.healthLabel}</span>
          {canDelete ? (
            <Button
              variant="secondary"
              type="button"
              disabled={isRemoving}
              onClick={handleRemoveLivestock}
            >
              {isRemoving ? t("common.removing") : t("livestock.detail.remove")}
            </Button>
          ) : null}
        </div>
      </section>

      {removeError ? <p className="form-error">{removeError}</p> : null}

      <ReadOnlyBanner />

      <section className="section">
        <div className="detail-grid field-meta-grid">
          <div className="detail-card">
            <span>{t("livestock.detail.species")}</span>
            <strong>{livestock.speciesLabel}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.detail.breed")}</span>
            <strong>{livestock.breed}</strong>
          </div>
          <div className="detail-card">
            <span>{t("common.status")}</span>
            <strong>{formatLivestockStatus(livestock.status)}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.detail.penLocation")}</span>
            <strong>{livestock.penLocation}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.detail.tagId")}</span>
            <strong>{livestock.tagId}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.detail.weight")}</span>
            <strong>{livestock.weightKg}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.detail.birthDate")}</span>
            <strong>{livestock.birthDate}</strong>
          </div>
          <div className="detail-card">
            <span>{t("livestock.detail.acquired")}</span>
            <strong>{livestock.acquiredDate}</strong>
          </div>
        </div>
        {livestock.notes !== "—" ? (
          <p className="form-hint" style={{ marginTop: 12 }}>
            {livestock.notes}
          </p>
        ) : null}
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2>{t("livestock.detail.recordsTitle")}</h2>
            <p>{t("livestock.detail.recordsDesc")}</p>
          </div>
        </div>

        {canManage ? (
          <form className="farm-form" onSubmit={handleAddRecord} style={{ marginBottom: 20 }}>
            <div className="form-grid">
              <label>
                {t("livestock.detail.recordType")}
                <select value={recordType} onChange={(e) => setRecordType(e.target.value)}>
                  {LIVESTOCK_RECORD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("livestock.detail.recordTitle")}
                <input
                  value={recordTitle}
                  onChange={(e) => setRecordTitle(e.target.value)}
                  placeholder={t("livestock.detail.recordTitlePlaceholder")}
                  required
                />
              </label>
              {recordType === "weight" ? (
                <label>
                  {t("livestock.detail.weightKg")}
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={recordWeight}
                    onChange={(e) => setRecordWeight(e.target.value)}
                  />
                </label>
              ) : null}
              <label className="form-grid-full">
                {t("common.notes")}
                <textarea
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  rows={2}
                />
              </label>
            </div>
            {recordError ? <p className="form-error">{recordError}</p> : null}
            <Button variant="primary" type="submit" disabled={isSavingRecord}>
              {isSavingRecord ? t("common.saving") : t("livestock.detail.addRecord")}
            </Button>
          </form>
        ) : null}

        <DataList
          rows={livestock.records}
          rowKey={(record) => record.id}
          emptyMessage={t("livestock.detail.recordsEmpty")}
          columns={[
            { key: "recordedAt", label: t("livestock.table.date") },
            { key: "type", label: t("livestock.table.type"), hideOnMobile: true },
            { key: "title", label: t("livestock.table.title") },
            { key: "notes", label: t("common.notes"), hideOnMobile: true },
          ]}
        />
      </section>
    </div>
  );
}
