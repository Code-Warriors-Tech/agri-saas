"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { usePermissions } from "../hooks/usePermissions";
import type { FarmListItem } from "../lib/types";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { useLanguage } from "./LanguageSelector";

type EquipmentItem = {
  id: string;
  name: string;
  type: string;
  farm: string;
  status: string;
  condition: string;
  service: string;
};

type EquipmentForm = {
  name: string;
  type: string;
  farmId: string;
  model: string;
  serialNumber: string;
  status: string;
  condition: string;
};

const initialForm: EquipmentForm = {
  name: "",
  type: "",
  farmId: "",
  model: "",
  serialNumber: "",
  status: "available",
  condition: "good",
};

type EquipmentRegistrarProps = {
  onRegistered?: () => void;
};

export function EquipmentRegistrar({ onRegistered }: EquipmentRegistrarProps) {
  const { t } = useLanguage();
  const { can } = usePermissions();
  const canRegister = can("canRegisterEquipment");
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const statusOptions = useMemo(
    () =>
      ["available", "in_use", "maintenance", "broken"] as const,
    [],
  );

  const conditionOptions = useMemo(
    () => ["new", "good", "fair", "poor"] as const,
    [],
  );

  const loadEquipment = useCallback(async () => {
    const response = await fetch("/api/equipment");
    const data = (await response.json()) as { equipment?: EquipmentItem[] };
    setEquipment(data.equipment ?? []);
  }, []);

  useEffect(() => {
    Promise.all([
      loadEquipment(),
      canRegister
        ? fetch("/api/farms")
            .then((res) => res.json())
            .then((data: { farms?: FarmListItem[] }) => setFarms(data.farms ?? []))
        : Promise.resolve(),
    ]).finally(() => setLoading(false));
  }, [loadEquipment, canRegister]);

  useEffect(() => {
    if (farms[0]?.id && !form.farmId) {
      setForm((current) => ({ ...current, farmId: farms[0].id }));
    }
  }, [farms, form.farmId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("equipment.errors.registerFailed"));
      }

      setForm({ ...initialForm, farmId: farms[0]?.id ?? "" });
      setIsOpen(false);
      setMessage(t("equipment.success.registered"));
      await loadEquipment();
      onRegistered?.();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : t("equipment.errors.registerFailed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("equipment.loading")}</p>;
  }

  return (
    <>
      {!canRegister ? (
        <p className="form-hint admin-only-hint">{t("equipment.viewOnlyExtended")}</p>
      ) : null}

      {canRegister ? (
        <div className="section-toolbar">
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            <FiPlus aria-hidden="true" />
            {isOpen ? t("equipment.closeForm") : t("equipment.register")}
          </Button>
        </div>
      ) : null}

      {isOpen && canRegister ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              {t("equipment.form.name")}
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("equipment.form.namePlaceholder")}
                required
              />
            </label>
            <label>
              {t("equipment.form.type")}
              <input
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                placeholder={t("equipment.form.typePlaceholder")}
                required
              />
            </label>
            <label>
              {t("equipment.form.farm")}
              <select
                value={form.farmId}
                onChange={(e) => setForm({ ...form, farmId: e.target.value })}
                required
              >
                <option value="">{t("inventory.form.selectFarm")}</option>
                {farms.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("equipment.form.model")}
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder={t("common.optional")}
              />
            </label>
            <label>
              {t("equipment.form.serial")}
              <input
                value={form.serialNumber}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                placeholder={t("common.optional")}
              />
            </label>
            <label>
              {t("equipment.form.status")}
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {t(`equipment.status.${status}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("equipment.form.condition")}
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
              >
                {conditionOptions.map((condition) => (
                  <option key={condition} value={condition}>
                    {t(`equipment.condition.${condition}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : t("equipment.register")}
          </Button>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}

      <DataList
        rows={equipment}
        rowKey={(item) => item.id}
        emptyMessage={
          canRegister ? t("equipment.empty.register") : t("equipment.empty.viewOnly")
        }
        columns={[
          { key: "name", label: t("equipment.table.equipment") },
          { key: "type", label: t("equipment.form.type"), hideOnMobile: true },
          { key: "farm", label: t("equipment.form.farm"), hideOnMobile: true },
          {
            key: "status",
            label: t("equipment.form.status"),
            render: (item) => (
              <span className={`status-pill ${item.status === "maintenance" ? "attention" : "healthy"}`}>
                {item.status}
              </span>
            ),
          },
          { key: "condition", label: t("equipment.form.condition"), hideOnMobile: true },
          { key: "service", label: t("equipment.table.nextService") },
        ]}
      />
    </>
  );
}
