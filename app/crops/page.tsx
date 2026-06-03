"use client";

import Link from "next/link";
import { Button } from "../../components/Button";
import { DataList } from "../../components/DataList";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { RoleGate } from "../../components/RoleGate";
import { WorkflowSteps } from "../../components/WorkflowSteps";
import { usePermissions } from "../../hooks/usePermissions";
import { getSampleCrops } from "../../lib/demo-data";

const lifecycleSteps = [
  "Create crop cycle",
  "Assign field",
  "Record activities",
  "Monitor progress",
  "Log harvest output",
];

export default function CropsPage() {
  const crops = getSampleCrops();
  const { isReadOnly } = usePermissions();

  return (
    <div className="page">
      <PageHeader
        title="Crop lifecycle tracking"
        description="Track planting logs, growth stages, inputs, pest reports, and harvest records across every field."
        actions={
          <RoleGate permission="canManageCrops">
            <Button variant="primary" href="/crops/crop-1">
              View active cycle
            </Button>
          </RoleGate>
        }
      />

      <ReadOnlyBanner />

      <section className="section">
        <h2>Standard workflow</h2>
        <WorkflowSteps steps={lifecycleSteps} currentStep={isReadOnly ? 4 : 3} />
      </section>

      <section className="section">
        <DataList
          rows={crops}
          rowKey={(crop) => crop.id}
          emptyMessage="No crop cycles yet. Start by creating a crop cycle and assigning a field."
          columns={[
            {
              key: "name",
              label: "Crop cycle",
              render: (crop) => (
                <Link className="table-link" href={`/crops/${crop.id}`}>
                  {crop.name}
                </Link>
              ),
            },
            { key: "farm", label: "Field / farm" },
            { key: "growthStage", label: "Growth stage", hideOnMobile: true },
            { key: "area", label: "Area", hideOnMobile: true },
            { key: "nextAction", label: "Next action" },
            {
              key: "health",
              label: "Health",
              render: (crop) => (
                <span className={`status-pill ${crop.health === "Healthy" || crop.health === "Stable" ? "healthy" : "attention"}`}>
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
      </section>
    </div>
  );
}
