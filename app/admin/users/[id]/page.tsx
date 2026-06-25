"use client";

import { PageHeader } from "../../../../components/PageHeader";
import { AdminUserDetail } from "../../../../components/AdminUserDetail";
import { useLanguage } from "../../../../components/LanguageSelector";

export default function AdminUserPage({ params }: { params: { id: string } }) {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader
        title={t("admin.userDetailTitle")}
        description={t("admin.userDetailDescription")}
        showRole={false}
      />
      <section className="section">
        <AdminUserDetail userId={params.id} />
      </section>
    </div>
  );
}
