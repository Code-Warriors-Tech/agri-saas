"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import type { FarmListItem } from "../lib/types";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";
import { FarmList } from "./FarmList";
import { ReadOnlyBanner } from "./ReadOnlyBanner";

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
        throw new Error(data.error ?? "Unable to add farm.");
      }

      await loadFarms();
      setForm(initialForm);
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to add farm.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">Loading farms…</p>;
  }

  return (
    <>
      <ReadOnlyBanner />

      {canManage ? (
        <div className="section-toolbar">
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            {isOpen ? "Close form" : "Add farm"}
          </Button>
        </div>
      ) : null}

      {isOpen && canManage ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Farm name
              <input name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              Region / state
              <input name="region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} required />
            </label>
            <label>
              Status
              <select name="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save farm"}
          </Button>
        </form>
      ) : null}

      <FarmList farms={farms} />
    </>
  );
}
