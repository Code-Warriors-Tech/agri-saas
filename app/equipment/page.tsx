"use client";

import { useEffect, useState } from "react";
import { DataList } from "../../components/DataList";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";

type EquipmentRow = {
  name: string;
  type: string;
  status: string;
  condition: string;
  service: string;
};

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/equipment")
      .then((res) => res.json())
      .then((data: { equipment?: EquipmentRow[] }) => setEquipment(data.equipment ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="Equipment tracking"
        description="Monitor tractors, irrigation kits, and harvest machinery."
      />

      <ReadOnlyBanner />

      <section className="section">
        {loading ? (
          <p className="form-hint">Loading equipment…</p>
        ) : (
          <DataList
            rows={equipment}
            rowKey={(item) => item.name}
            emptyMessage="No equipment registered yet. Add machinery tied to a farm."
            columns={[
              { key: "name", label: "Equipment" },
              { key: "type", label: "Type", hideOnMobile: true },
              {
                key: "status",
                label: "Status",
                render: (item) => (
                  <span className={`status-pill ${item.status === "maintenance" ? "attention" : "healthy"}`}>
                    {item.status}
                  </span>
                ),
              },
              { key: "condition", label: "Condition", hideOnMobile: true },
              { key: "service", label: "Next service" },
            ]}
          />
        )}
      </section>
    </div>
  );
}
