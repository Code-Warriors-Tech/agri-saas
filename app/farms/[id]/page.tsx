"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { CropListItem, FarmListItem } from "../../../lib/types";
import { LivestockManager } from "../../../components/LivestockManager";

export default function FarmDetailsPage() {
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
    return <p className="form-hint">Loading farm…</p>;
  }

  if (missing || !farm) {
    return (
      <div className="empty-state">
        Farm not found. <Link href="/farms">Back to farms</Link>
      </div>
    );
  }

  return (
    <div>
      <section className="section farm-detail-hero">
        <div>
          <Link className="back-link" href="/farms">
            Back to farms
          </Link>
          <h1>{farm.name}</h1>
          <p>
            {farm.region} · {farm.manager ?? "Unassigned"}
          </p>
        </div>
        <span className={`status-pill ${farm.status === "active" ? "healthy" : "attention"}`}>{farm.status}</span>
      </section>

      <section className="section">
        <div className="detail-grid field-meta-grid">
          <div className="detail-card">
            <span>Region</span>
            <strong>{farm.region}</strong>
          </div>
          <div className="detail-card">
            <span>Total area</span>
            <strong>{farm.area}</strong>
          </div>
          <div className="detail-card">
            <span>Soil type</span>
            <strong>{farm.soilType}</strong>
          </div>
          <div className="detail-card">
            <span>Last updated</span>
            <strong>{farm.lastInspection}</strong>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2>Crops</h2>
            <p>Crops linked to this farm.</p>
          </div>
          <strong>{crops.length} crops</strong>
        </div>

        {crops.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>Stage</th>
                <th>Notes</th>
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
          <div className="empty-state">No crops linked to this farm yet.</div>
        )}
      </section>

      <section className="section" id="livestock">
        <div className="section-header">
          <div>
            <h2>Livestock</h2>
            <p>Herds and animals on this farm.</p>
          </div>
          <Link className="widget-link" href={`/livestock?farmId=${id}`}>
            View all
          </Link>
        </div>
        <LivestockManager farmId={id} compact />
      </section>
    </div>
  );
}
