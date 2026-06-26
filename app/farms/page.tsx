"use client";

import { FarmManager } from "../../components/FarmManager";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { useLanguage } from "../../components/LanguageSelector";
import { usePermissions } from "../../hooks/usePermissions";

export default function FarmsPage() {
  const { t } = useLanguage();
  const { can } = usePermissions();
  const canManage = can("canManageFarms");

  return (
    <div className="page">
      <PageHeader
        title={t("farms.title")}
        description={canManage ? t("farms.description") : t("farms.descriptionViewOnly")}
      />

      <ReadOnlyBanner />

      <section className="section">
        <FarmManager />
      </section>
    </div>
  );
}
