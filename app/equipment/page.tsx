"use client";

import { EquipmentRegistrar } from "../../components/EquipmentRegistrar";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { useLanguage } from "../../components/LanguageSelector";
import { usePermissions } from "../../hooks/usePermissions";

export default function EquipmentPage() {
  const { can } = usePermissions();
  const { t } = useLanguage();
  const canRegister = can("canRegisterEquipment");

  return (
    <div className="page">
      <PageHeader
        title={t("equipment.title")}
        description={canRegister ? t("equipment.description") : t("equipment.descriptionViewOnly")}
      />

      <ReadOnlyBanner />

      <section className="section">
        <EquipmentRegistrar />
      </section>
    </div>
  );
}
