"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LivestockManager } from "../../components/LivestockManager";
import { PageHeader } from "../../components/PageHeader";
import { WorkflowSteps } from "../../components/WorkflowSteps";

const workflowSteps = [
  "Register herd or animal group",
  "Assign to a farm & pen",
  "Log health & weight records",
  "Monitor status and treatment",
];

function LivestockPageContent() {
  const searchParams = useSearchParams();
  const farmId = searchParams.get("farmId") ?? undefined;

  return (
    <div className="page">
      <PageHeader
        title="Livestock management"
        description="Track herds and animals across farms — species, head count, health status, pens, and care records."
      />

      <section className="section">
        <h2>Standard workflow</h2>
        <WorkflowSteps steps={workflowSteps} currentStep={2} />
      </section>

      <section className="section">
        <LivestockManager farmId={farmId} />
      </section>
    </div>
  );
}

export default function LivestockPage() {
  return (
    <Suspense fallback={<p className="form-hint">Loading livestock…</p>}>
      <LivestockPageContent />
    </Suspense>
  );
}
