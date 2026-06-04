"use client";

import { PageHeader } from "../../components/PageHeader";
import { CropRegistrar } from "../../components/CropRegistrar";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { WorkflowSteps } from "../../components/WorkflowSteps";
import { usePermissions } from "../../hooks/usePermissions";

const lifecycleSteps = [
  "Administrator registers crop",
  "Assign field / crop cycle",
  "Record activities",
  "Monitor progress",
  "Log harvest output",
];

export default function CropsPage() {
  const { isReadOnly, can } = usePermissions();
  const canRegister = can("canRegisterCrops");

  return (
    <div className="page">
      <PageHeader
        title="Crop lifecycle tracking"
        description={
          canRegister
            ? "Register crops on farms, then track planting, growth stages, and harvest records."
            : "View crop records across your farms. New crops must be registered by an administrator."
        }
      />

      <ReadOnlyBanner />

      <section className="section">
        <h2>Standard workflow</h2>
        <WorkflowSteps steps={lifecycleSteps} currentStep={isReadOnly ? 4 : canRegister ? 1 : 3} />
      </section>

      <section className="section">
        <CropRegistrar />
      </section>
    </div>
  );
}
