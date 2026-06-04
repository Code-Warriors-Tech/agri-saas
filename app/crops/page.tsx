"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { DataList } from "../../components/DataList";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { WorkflowSteps } from "../../components/WorkflowSteps";
import { usePermissions } from "../../hooks/usePermissions";
import type { CropListItem } from "../../lib/types";

const lifecycleSteps = [
  "Create crop cycle",
  "Assign field",
  "Record activities",
  "Monitor progress",
  "Log harvest output",
];

export default function CropsPage() {
  const [crops, setCrops] = useState<CropListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { isReadOnly } = usePermissions();

  useEffect(() => {
    fetch("/api/crops")
      .then((res) => res.json())
      .then((data: { crops?: CropListItem[] }) => setCrops(data.crops ?? []))
      .finally(() => setLoading(false));
  }, []);

  const firstCropId = crops[0]?.id;

  return (
    <div className="page">
      <PageHeader
        title="Crop lifecycle tracking"
        description="Track planting logs, growth stages, inputs, pest reports, and harvest records across every field."
        actions={
          firstCropId ? (
            <Button variant="primary" href={`/crops/${firstCropId}`}>
              View crop
            </Button>
          ) : null
        }
      />

      <ReadOnlyBanner />

      <section className="section">
        <h2>Standard workflow</h2>
        <WorkflowSteps steps={lifecycleSteps} currentStep={isReadOnly ? 4 : 3} />
      </section>

      <section className="section">
        {loading ? (
          <p className="form-hint">Loading crops…</p>
        ) : (
          <DataList
            rows={crops}
            rowKey={(crop) => crop.id}
            emptyMessage="No crops yet. Add a farm, then register crops linked to that farm."
            columns={[
              {
                key: "name",
                label: "Crop",
                render: (crop) => (
                  <Link className="table-link" href={`/crops/${crop.id}`}>
                    {crop.name}
                  </Link>
                ),
              },
              { key: "farm", label: "Farm" },
              { key: "growthStage", label: "Growth stage", hideOnMobile: true },
              { key: "area", label: "Area", hideOnMobile: true },
              { key: "nextAction", label: "Notes" },
              {
                key: "health",
                label: "Status",
                render: (crop) => (
                  <span
                    className={`status-pill ${crop.health === "Stable" || crop.health === "Harvested" ? "healthy" : "attention"}`}
                  >
                    {crop.health}
                  </span>
                ),
              },
              {
                key: "details",
                label: "Details",
                render: (crop) => (
                  <Button variant="table" href={`/crops/${crop.id}`}>
                    Open
                  </Button>
                ),
              },
            ]}
          />
        )}
      </section>
    </div>
  );
}
