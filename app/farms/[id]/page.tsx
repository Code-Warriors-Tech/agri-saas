"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { LivestockManager } from "../../../components/LivestockManager";
import { ReadOnlyBanner } from "../../../components/ReadOnlyBanner";
import { useLanguage } from "../../../components/LanguageSelector";
import type { CropListItem, FarmListItem } from "../../../lib/types";

export default function FarmDetailsPage() {
  const { t } = useLanguage();
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [farm, setFarm] = useState<FarmListItem | null>(null);
  const [crops, setCrops] = useState<CropListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!id) return;

    Promise.all([
      fetch(`/api/farms/${id}`).then((res) => res.json()),
      fetch(`/api/crops?farmId=${id}`).then((res) => res.json()),
    ])
      .then(([farmData, cropData]) => {
        if (!farmData.farm) {
          setMissing(true);
          return;
        }
        setFarm(farmData.farm);
        setCrops(cropData.crops ?? []);
      })
      .finally(() => setLoading(false));
  }, [id]);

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
