"use client";

import { EquipmentRegistrar } from "../../components/EquipmentRegistrar";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { usePermissions } from "../../hooks/usePermissions";

export default function EquipmentPage() {
  const { can } = usePermissions();
  const canRegister = can("canRegisterEquipment");

  return (
    <div className="page">
      <PageHeader
        title="Equipment tracking"
        description={
          canRegister
            ? "Register and monitor tractors, irrigation kits, and harvest machinery per farm."
            : "View equipment across your farms. New machinery must be registered by an administrator."
        }
      />

      <ReadOnlyBanner />

      <section className="section">
        <EquipmentRegistrar />
      </section>
    </div>
  );
}
