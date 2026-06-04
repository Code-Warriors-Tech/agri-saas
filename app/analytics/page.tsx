"use client";

import { useEffect, useState } from "react";
import { AnalyticsCharts } from "../../components/AnalyticsCharts";
import { PageHeader } from "../../components/PageHeader";
import type { CropAreaPoint, YieldTrendPoint } from "../../lib/types";

export default function AnalyticsPage() {
  const [stats, setStats] = useState<{ label: string; value: number | string }[]>([]);
  const [yieldTrends, setYieldTrends] = useState<YieldTrendPoint[]>([]);
  const [cropAreas, setCropAreas] = useState<CropAreaPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setStats(data.stats ?? []);
          setYieldTrends(data.yieldTrends ?? []);
          setCropAreas(data.cropAreas ?? []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="Analytics & reporting"
        description="Yield analysis, productivity trends, and crop area from your live farm data."
      />

      <section className="section">
        <h2>Season KPIs</h2>
        {loading ? (
          <p className="form-hint">Loading analytics…</p>
        ) : stats.length === 0 ? (
          <p className="form-hint">Add farms, crops, and harvest logs to populate analytics.</p>
        ) : (
          <div className="kpi-grid">
            {stats.map((item) => (
              <div className="kpi-card" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        {loading ? null : yieldTrends.length === 0 && cropAreas.length === 0 ? (
          <p className="form-hint">Charts appear when harvest and crop-cycle data is available.</p>
        ) : (
          <AnalyticsCharts yieldTrends={yieldTrends} cropAreas={cropAreas} />
        )}
      </section>
    </div>
  );
}
