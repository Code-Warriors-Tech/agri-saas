"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import type { FarmListItem } from "../lib/types";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";
import { FarmList } from "./FarmList";
import { ReadOnlyBanner } from "./ReadOnlyBanner";
import { useLanguage } from "./LanguageSelector";

type FarmForm = {
  name: string;
  region: string;
  status: string;
};

const initialForm: FarmForm = {
  name: "",
  region: "",
  status: "active",
};

export function FarmManager() {
  const { can } = usePermissions();
  const { t } = useLanguage();
  const canManage = can("canManageFarms");
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadFarms = useCallback(async () => {
    const response = await fetch("/api/farms");
    const data = (await response.json()) as { farms?: FarmListItem[] };
    setFarms(data.farms ?? []);
  }, []);

  useEffect(() => {
    loadFarms().finally(() => setLoading(false));
  }, [loadFarms]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/farms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          region: form.region,
          status: form.status,
        }),
      });

      const data = (await response.json()) as { farm?: FarmListItem; error?: string };

      if (!response.ok || !data.farm) {
        throw new Error(data.error ?? t("farms.errors.addFailed"));
      }

      await loadFarms();
      setForm(initialForm);
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("farms.errors.addFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">{t("farms.loading")}</p>;
  }

  return (
    <>
      <ReadOnlyBanner />

      {canManage ? (
        <div className="section-toolbar">
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            {isOpen ? t("common.closeForm") : t("farms.addFarm")}
          </Button>
        </div>
      ) : null}

      {isOpen && canManage ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              {t("farms.form.name")}
              <input name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              {t("farms.form.region")}
              <input name="region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} required />
            </label>
            <label>
              {t("farms.form.status")}
              <select name="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">{t("common.active")}</option>
                <option value="inactive">{t("common.inactive")}</option>
              </select>
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : t("farms.saveFarm")}
          </Button>
        </form>
      ) : null}

      <FarmList farms={farms} />
    </>
  );
}
