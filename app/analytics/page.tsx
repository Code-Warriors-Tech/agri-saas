"use client";

import { useEffect, useState } from "react";
import { AnalyticsCharts } from "../../components/AnalyticsCharts";
import { PageHeader } from "../../components/PageHeader";
import { useLanguage } from "../../components/LanguageSelector";
import type { CropAreaPoint, YieldTrendPoint } from "../../lib/types";

export default function AnalyticsPage() {
  const { t } = useLanguage();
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
      <PageHeader title={t("analytics.title")} description={t("analytics.description")} />

      <section className="section">
        <h2>{t("analytics.kpis")}</h2>
        {loading ? (
          <p className="form-hint">{t("analytics.loading")}</p>
        ) : stats.length === 0 ? (
          <p className="form-hint">{t("analytics.emptyStats")}</p>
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
          <p className="form-hint">{t("analytics.emptyCharts")}</p>
        ) : (
          <AnalyticsCharts yieldTrends={yieldTrends} cropAreas={cropAreas} />
        )}
      </section>
    </div>
  );
}
