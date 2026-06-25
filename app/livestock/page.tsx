"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LivestockManager } from "../../components/LivestockManager";
import { PageHeader } from "../../components/PageHeader";
import { WorkflowSteps } from "../../components/WorkflowSteps";
import { useLanguage } from "../../components/LanguageSelector";

function LivestockPageContent() {
  const searchParams = useSearchParams();
  const farmId = searchParams.get("farmId") ?? undefined;
  const { t } = useLanguage();

  const workflowSteps = [
    t("livestock.workflow.step1"),
    t("livestock.workflow.step2"),
    t("livestock.workflow.step3"),
    t("livestock.workflow.step4"),
  ];

  return (
    <div className="page">
      <PageHeader title={t("livestock.title")} description={t("livestock.description")} />

      <section className="section">
        <h2>{t("livestock.workflow.title")}</h2>
        <WorkflowSteps steps={workflowSteps} currentStep={2} ariaLabelKey="livestock.workflow.title" />
      </section>

      <section className="section">
        <LivestockManager farmId={farmId} />
      </section>
    </div>
  );
}

export default function LivestockPage() {
  const { t } = useLanguage();

  return (
    <Suspense fallback={<p className="form-hint">{t("livestock.loading")}</p>}>
      <LivestockPageContent />
    </Suspense>
  );
}
