"use client";

import { DataList } from "../../components/DataList";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";

const equipment = [
  { name: "Massey Ferguson 375", type: "Tractor", status: "Available", condition: "Good", service: "Jul 1, 2026" },
  { name: "Solar Drip Irrigation Kit", type: "Irrigator", status: "In use", condition: "Good", service: "Sep 15, 2026" },
  { name: "Cassava Harvester", type: "Harvester", status: "Maintenance", condition: "Good", service: "May 20, 2026" },
];

export default function EquipmentPage() {
  return (
    <div className="page">
      <PageHeader
        title="Equipment tracking"
        description="Monitor tractors, irrigation kits, and harvest machinery used on Nigerian farms."
      />

      <ReadOnlyBanner />

      <section className="section">
        <DataList
          rows={equipment}
          rowKey={(item) => item.name}
          columns={[
            { key: "name", label: "Equipment" },
            { key: "type", label: "Type", hideOnMobile: true },
            {
              key: "status",
              label: "Status",
              render: (item) => (
                <span className={`status-pill ${item.status === "Maintenance" ? "attention" : "healthy"}`}>{item.status}</span>
              ),
            },
            { key: "condition", label: "Condition", hideOnMobile: true },
            { key: "service", label: "Next service" },
          ]}
        />
      </section>
    </div>
  );
}
