"use client";

import { FarmManager } from "../../components/FarmManager";
import { PageHeader } from "../../components/PageHeader";
import { useLanguage } from "../../components/LanguageSelector";

export default function FarmsPage() {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader title={t("farms.title")} description={t("farms.description")} />

      <section className="section">
        <FarmManager />
      </section>
    </div>
  );
}
