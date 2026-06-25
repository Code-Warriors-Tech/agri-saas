"use client";

import { PageHeader } from "../../components/PageHeader";
import { CropRegistrar } from "../../components/CropRegistrar";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { WorkflowSteps } from "../../components/WorkflowSteps";
import { useLanguage } from "../../components/LanguageSelector";
import { usePermissions } from "../../hooks/usePermissions";

export default function CropsPage() {
  const { isReadOnly, can } = usePermissions();
  const { t } = useLanguage();
  const canRegister = can("canRegisterCrops");

  const lifecycleSteps = [
    t("crops.workflow.step1"),
    t("crops.workflow.step2"),
    t("crops.workflow.step3"),
    t("crops.workflow.step4"),
    t("crops.workflow.step5"),
  ];

  return (
    <div className="page">
      <PageHeader
        title={t("crops.title")}
        description={canRegister ? t("crops.description") : t("crops.descriptionViewOnly")}
      />

      <ReadOnlyBanner />

      <section className="section">
        <h2>{t("crops.workflow.title")}</h2>
        <WorkflowSteps steps={lifecycleSteps} currentStep={isReadOnly ? 4 : canRegister ? 1 : 3} />
      </section>

      <section className="section">
        <CropRegistrar />
      </section>
    </div>
  );
}
