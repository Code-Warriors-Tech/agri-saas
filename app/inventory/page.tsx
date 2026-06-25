"use client";

import { PageHeader } from "../../components/PageHeader";
import { InventoryManager } from "../../components/InventoryManager";
import { useLanguage } from "../../components/LanguageSelector";

export default function InventoryPage() {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader title={t("inventory.title")} description={t("inventory.description")} />

      <section className="section">
        <InventoryManager />
      </section>
    </div>
  );
}
