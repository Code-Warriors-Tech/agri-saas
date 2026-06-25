"use client";

import { PageHeader } from "../../../../components/PageHeader";
import { AdminOrganizationDetail } from "../../../../components/AdminOrganizationDetail";
import { useLanguage } from "../../../../components/LanguageSelector";

export default function AdminOrganizationPage({ params }: { params: { id: string } }) {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader
        title={t("admin.orgDetailTitle")}
        description={t("admin.orgDetailDescription")}
        showRole={false}
      />
      <section className="section">
        <AdminOrganizationDetail organizationId={params.id} />
      </section>
    </div>
  );
}
