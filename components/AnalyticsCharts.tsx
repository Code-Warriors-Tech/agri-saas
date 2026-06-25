"use client";

import type { CropAreaPoint, YieldTrendPoint } from "../lib/types";
import { useLanguage } from "./LanguageSelector";

type AnalyticsChartsProps = {
  yieldTrends: YieldTrendPoint[];
  cropAreas: CropAreaPoint[];
};

function buildLinePoints(data: YieldTrendPoint[]) {
  const width = 520;
  const height = 220;
  const padding = 32;
  const values = data.map((item) => item.yield);
  const min = Math.min(...values) - 0.5;
  const max = Math.max(...values) + 0.5;
  const range = max - min || 1;

  return data
    .map((item, index) => {
      const x = padding + (index / Math.max(data.length - 1, 1)) * (width - padding * 2);
      const y = height - padding - ((item.yield - min) / range) * (height - padding * 2);

      return { ...item, x, y };
    });
}

export function AnalyticsCharts({ yieldTrends, cropAreas }: AnalyticsChartsProps) {
  const { t } = useLanguage();
  const linePoints = buildLinePoints(yieldTrends);
  const linePath = linePoints.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const maxHectares = Math.max(...cropAreas.map((item) => item.hectares), 1);

  return (
    <div className="analytics-grid">
      <article className="analytics-card">
        <div className="chart-header">
          <div>
            <h2>{t("analytics.charts.yieldTitle")}</h2>
            <p>{t("analytics.charts.yieldDesc")}</p>
          </div>
        </div>

        <svg className="line-chart" viewBox="0 0 520 220" role="img" aria-label={t("analytics.charts.yieldAria")}>
          <path className="chart-grid-line" d="M 32 48 H 488" />
          <path className="chart-grid-line" d="M 32 110 H 488" />
          <path className="chart-grid-line" d="M 32 172 H 488" />
          <path className="line-chart-path" d={linePath} />
          {linePoints.map((point) => (
            <g key={point.season}>
              <circle className="line-chart-dot" cx={point.x} cy={point.y} r="5" />
              <text className="chart-label" x={point.x} y="204" textAnchor="middle">
                {point.season}
              </text>
            </g>
          ))}
        </svg>
      </article>

      <article className="analytics-card">
        <div className="chart-header">
          <div>
            <h2>{t("analytics.charts.areaTitle")}</h2>
            <p>{t("analytics.charts.areaDesc")}</p>
          </div>
          <strong>{cropAreas.reduce((total, item) => total + item.hectares, 0)} ha</strong>
        </div>

        <div className="bar-chart" role="img" aria-label={t("analytics.charts.areaDesc")}>
          {cropAreas.map((item) => (
            <div className="bar-row" key={item.crop}>
              <div className="bar-meta">
                <span>{item.crop}</span>
                <strong>{item.hectares} ha</strong>
              </div>
              <div className="bar-track">
                <span style={{ width: `${(item.hectares / maxHectares) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
