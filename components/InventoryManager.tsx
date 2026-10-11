"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { usePermissions } from "../hooks/usePermissions";
import { canRecordInventory } from "../lib/permissions";
import type { FarmListItem } from "../lib/types";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { useLanguage } from "./LanguageSelector";
import { ReadOnlyBanner } from "./ReadOnlyBanner";

type InventoryRow = {
  name: string;
  type: string;
  quantity: string;
  reorder: string;
  location: string;
  alert: string;
};

const INVENTORY_TYPES = [
  "SEED",
  "FERTILIZER",
  "PESTICIDE",
  "HERBICIDE",
  "FUEL",
  "TOOL",
  "EQUIPMENT",
  "OTHER",
] as const;

type InventoryForm = {
  name: string;
  farmId: string;
  type: string;
  quantity: string;
  unit: string;
  minQuantity: string;
  storageLocation: string;
  unitPrice: string;
  category: string;
};

const initialForm: InventoryForm = {
  name: "",
  farmId: "",
  type: "FERTILIZER",
  quantity: "",
  unit: "kg",
  minQuantity: "",
  storageLocation: "",
  unitPrice: "",
  category: "crop_input",
};

function formatInventoryType(type: string) {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

export function InventoryManager() {
  const { role } = usePermissions();
  const { t } = useLanguage();
  const canRecord = canRecordInventory(role);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadInventory = useCallback(async () => {
    const response = await fetch("/api/inventory");
    const data = (await response.json()) as { inventory?: InventoryRow[] };
    setInventory(data.inventory ?? []);
  }, []);

  useEffect(() => {
    Promise.all([
      loadInventory(),
      canRecord
        ? fetch("/api/farms")
            .then((res) => res.json())
            .then((data: { farms?: FarmListItem[] }) => setFarms(data.farms ?? []))
        : Promise.resolve(),
    ]).finally(() => setLoading(false));
  }, [loadInventory, canRecord]);

  useEffect(() => {
    if (farms[0]?.id && !form.farmId) {
      setForm((current) => ({ ...current, farmId: farms[0].id }));
    }
  }, [farms, form.farmId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const quantity = Number.parseFloat(form.quantity);
      const minQuantity = form.minQuantity ? Number.parseFloat(form.minQuantity) : undefined;

      if (!form.name.trim() || !form.farmId || Number.isNaN(quantity) || quantity < 0) {
        throw new Error(t("inventory.validationRequired"));
      }

      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          farmId: form.farmId,
          type: form.type,
          quantity,
          unit: form.unit.trim() || "kg",
          minQuantity,
          unitPrice: form.unitPrice ? Number.parseFloat(form.unitPrice) : undefined,
          category: form.category,
          storageLocation: form.storageLocation.trim() || undefined,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? t("inventory.errors.addFailed"));
      }

      await loadInventory();
      setForm({ ...initialForm, farmId: farms[0]?.id ?? "" });
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("inventory.errors.addFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("inventory.loading")}</p>;
  }

  return (
    <>
      <ReadOnlyBanner />

      {canRecord ? (
        farms.length === 0 ? (
          <p className="form-hint">{t("inventory.noFarmsHint")}</p>
        ) : (
          <div className="section-toolbar">
            <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
              <FiPlus aria-hidden="true" />
              {isOpen ? t("common.closeForm") : t("inventory.addItem")}
            </Button>
          </div>
        )
      ) : null}

      {isOpen && canRecord && farms.length > 0 ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              {t("inventory.form.name")}
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("inventory.form.namePlaceholder")}
                required
              />
            </label>
            <label>
              {t("inventory.form.farm")}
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
              {t("inventory.form.type")}
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {INVENTORY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {formatInventoryType(type)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("inventory.form.quantity")}
              <input
                type="number"
                min={0}
                step="any"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
              />
            </label>
            <label>
              {t("inventory.form.unit")}
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="kg"
              />
            </label>
            <label>
              Used for
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="crop_input">Crop production</option>
                <option value="livestock_feed">Livestock feed</option>
                <option value="livestock_health">Livestock health</option>
                <option value="general">General farm use</option>
              </select>
            </label>
            <label>
              Cost per unit (₦)
              <input type="number" min={0} step="any" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} placeholder={t("common.optional")} />
            </label>
            <label>
              {t("inventory.form.reorderAt")}
              <input
                type="number"
                min={0}
                step="any"
                value={form.minQuantity}
                onChange={(e) => setForm({ ...form, minQuantity: e.target.value })}
                placeholder={t("common.optional")}
              />
            </label>
            <label className="form-grid-full">
              {t("inventory.form.location")}
              <input
                value={form.storageLocation}
                onChange={(e) => setForm({ ...form, storageLocation: e.target.value })}
                placeholder={t("inventory.form.locationPlaceholder")}
              />
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : t("inventory.saveItem")}
          </Button>
        </form>
      ) : null}

      <DataList
        rows={inventory}
        rowKey={(item) => item.name}
        emptyMessage={canRecord ? t("inventory.empty.manage") : t("inventory.empty.viewOnly")}
        columns={[
          { key: "name", label: t("inventory.table.item") },
          { key: "type", label: t("inventory.table.type"), hideOnMobile: true },
          { key: "quantity", label: t("inventory.table.onHand") },
          { key: "reorder", label: t("inventory.table.reorderAt"), hideOnMobile: true },
          { key: "location", label: t("inventory.table.location"), hideOnMobile: true },
          {
            key: "alert",
            label: t("inventory.table.alert"),
            render: (item) => (
              <span className={`status-pill ${item.alert === "OK" ? "healthy" : "attention"}`}>
                {item.alert}
              </span>
            ),
          },
        ]}
      />
    </>
  );
}
