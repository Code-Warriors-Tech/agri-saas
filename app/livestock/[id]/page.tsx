"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "../../../components/Button";
import { DataList } from "../../../components/DataList";
import { ReadOnlyBanner } from "../../../components/ReadOnlyBanner";
import { usePermissions } from "../../../hooks/usePermissions";
import {
  LIVESTOCK_RECORD_TYPES,
  formatLivestockSpecies,
  formatLivestockStatus,
} from "../../../lib/livestock";
import type { LivestockDetail } from "../../../lib/types";

export default function LivestockDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const { can } = usePermissions();
  const canManage = can("canManageLivestock");
  const [livestock, setLivestock] = useState<LivestockDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [recordTitle, setRecordTitle] = useState("");
  const [recordType, setRecordType] = useState("health_check");
  const [recordNotes, setRecordNotes] = useState("");
  const [recordWeight, setRecordWeight] = useState("");
  const [recordError, setRecordError] = useState("");
  const [isSavingRecord, setIsSavingRecord] = useState(false);

  function loadDetail() {
    return fetch(`/api/livestock/${id}`)
      .then((res) => res.json())
      .then((data: { livestock?: LivestockDetail; error?: string }) => {
        if (!data.livestock) {
          setMissing(true);
          return;
        }
        setLivestock(data.livestock);
      });
  }

  useEffect(() => {
    if (!id) return;
    loadDetail().finally(() => setLoading(false));
  }, [id]);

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
        throw new Error(data.error ?? "Unable to add record.");
      }

      setRecordTitle("");
      setRecordNotes("");
      setRecordWeight("");
      await loadDetail();
    } catch (caughtError) {
      setRecordError(
        caughtError instanceof Error ? caughtError.message : "Unable to add record."
      );
    } finally {
      setIsSavingRecord(false);
    }
  }

  if (loading) {
    return <p className="form-hint">Loading livestock…</p>;
  }

  if (missing || !livestock) {
    return (
      <div className="empty-state">
        Livestock record not found. <Link href="/livestock">Back to livestock</Link>
      </div>
    );
  }

  const healthClass =
    livestock.healthStatus === "HEALTHY" ? "healthy" : "attention";

  return (
    <div className="page">
      <section className="section farm-detail-hero">
        <div>
          <Link className="back-link" href="/livestock">
            Back to livestock
          </Link>
          <h1>{livestock.label}</h1>
          <p>
            {formatLivestockSpecies(livestock.species)} · {livestock.farm} · {livestock.headCount}{" "}
            head{livestock.headCount === 1 ? "" : "s"}
          </p>
        </div>
        <span className={`status-pill ${healthClass}`}>{livestock.healthLabel}</span>
      </section>

      <ReadOnlyBanner />

      <section className="section">
        <div className="detail-grid field-meta-grid">
          <div className="detail-card">
            <span>Species</span>
            <strong>{livestock.speciesLabel}</strong>
          </div>
          <div className="detail-card">
            <span>Breed</span>
            <strong>{livestock.breed}</strong>
          </div>
          <div className="detail-card">
            <span>Status</span>
            <strong>{formatLivestockStatus(livestock.status)}</strong>
          </div>
          <div className="detail-card">
            <span>Pen / location</span>
            <strong>{livestock.penLocation}</strong>
          </div>
          <div className="detail-card">
            <span>Tag ID</span>
            <strong>{livestock.tagId}</strong>
          </div>
          <div className="detail-card">
            <span>Weight</span>
            <strong>{livestock.weightKg}</strong>
          </div>
          <div className="detail-card">
            <span>Birth date</span>
            <strong>{livestock.birthDate}</strong>
          </div>
          <div className="detail-card">
            <span>Acquired</span>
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
            <h2>Care records</h2>
            <p>Vaccinations, health checks, weights, and treatments.</p>
          </div>
        </div>

        {canManage ? (
          <form className="farm-form" onSubmit={handleAddRecord} style={{ marginBottom: 20 }}>
            <div className="form-grid">
              <label>
                Record type
                <select value={recordType} onChange={(e) => setRecordType(e.target.value)}>
                  {LIVESTOCK_RECORD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Title
                <input
                  value={recordTitle}
                  onChange={(e) => setRecordTitle(e.target.value)}
                  placeholder="Annual vaccination"
                  required
                />
              </label>
              {recordType === "weight" ? (
                <label>
                  Weight (kg)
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
                Notes
                <textarea
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  rows={2}
                />
              </label>
            </div>
            {recordError ? <p className="form-error">{recordError}</p> : null}
            <Button variant="primary" type="submit" disabled={isSavingRecord}>
              {isSavingRecord ? "Saving…" : "Add record"}
            </Button>
          </form>
        ) : null}

        <DataList
          rows={livestock.records}
          rowKey={(record) => record.id}
          emptyMessage="No care records yet."
          columns={[
            { key: "recordedAt", label: "Date" },
            { key: "type", label: "Type", hideOnMobile: true },
            { key: "title", label: "Title" },
            { key: "notes", label: "Notes", hideOnMobile: true },
          ]}
        />
      </section>
    </div>
  );
}
