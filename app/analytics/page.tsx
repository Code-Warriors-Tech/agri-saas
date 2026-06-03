import { AnalyticsCharts } from "../../components/AnalyticsCharts";
import { PageHeader } from "../../components/PageHeader";
import { getCropAreas, getSampleStats, getYieldTrends } from "../../lib/demo-data";

export default function AnalyticsPage() {
  const stats = getSampleStats();

  return (
    <div className="page">
      <PageHeader
        title="Analytics & reporting"
        description="Yield analysis, productivity trends, cost analysis, revenue reports, and input utilization."
      />

      <section className="section">
        <h2>Season KPIs</h2>
        <div className="kpi-grid">
          {stats.map((item) => (
            <div className="kpi-card" key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
          <div className="kpi-card">
            <span>Input utilization</span>
            <strong>87%</strong>
          </div>
          <div className="kpi-card">
            <span>Cost per hectare</span>
            <strong>₦1,020,000</strong>
          </div>
        </div>
      </section>

      <section className="section">
        <AnalyticsCharts yieldTrends={getYieldTrends()} cropAreas={getCropAreas()} />
      </section>
    </div>
  );
}
