"use client";

import { PageHeader } from "../../components/PageHeader";
import { PlatformAdmin } from "../../components/PlatformAdmin";
import { useLanguage } from "../../components/LanguageSelector";

export default function AdminPage() {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader
        title={t("admin.title")}
        description={t("admin.description")}
        showRole={false}
      />

      <section className="section">
        <PlatformAdmin />
      </section>
    </div>
  );
}
