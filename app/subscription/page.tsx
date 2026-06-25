"use client";

import { Suspense } from "react";
import { PageHeader } from "../../components/PageHeader";
import { SubscriptionManager } from "../../components/SubscriptionManager";
import { useLanguage } from "../../components/LanguageSelector";

function SubscriptionContent() {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader
        title={t("subscription.title")}
        description={t("subscription.description")}
        showRole={false}
      />

      <section className="section">
        <SubscriptionManager />
      </section>
    </div>
  );
}

export default function SubscriptionPage() {
  const { t } = useLanguage();

  return (
    <Suspense fallback={<p className="form-hint">{t("subscription.loading")}</p>}>
      <SubscriptionContent />
    </Suspense>
  );
}
