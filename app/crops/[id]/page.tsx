"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { CropListItem } from "../../../lib/types";

export default function CropDetailsPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [crop, setCrop] = useState<CropListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!id) return;

    fetch(`/api/crops/${id}`)
      .then((res) => res.json())
      .then((data: { crop?: CropListItem; error?: string }) => {
        if (!data.crop) {
          setMissing(true);
          return;
        }
        setCrop(data.crop);
      })
      .finally(() => setLoading(false));
  }, [id]);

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
        <h1>{crop.name}</h1>
        <p>
          {crop.variety} · {crop.farm}
        </p>
      </section>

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
      </section>
    </div>
  );
}
