"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { usePermissions } from "../hooks/usePermissions";
import type { CropListItem, FarmListItem } from "../lib/types";
import { Button } from "./Button";
import { DataList } from "./DataList";

type CropForm = {
  name: string;
  variety: string;
  category: string;
  farmIds: string[];
};

const initialForm: CropForm = {
  name: "",
  variety: "",
  category: "",
  farmIds: [],
};

type CropRegistrarProps = {
  onRegistered?: () => void;
};

export function CropRegistrar({ onRegistered }: CropRegistrarProps) {
  const { can } = usePermissions();
  const canRegister = can("canRegisterCrops");
  const [crops, setCrops] = useState<CropListItem[]>([]);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadCrops = useCallback(async () => {
    const response = await fetch("/api/crops");
    const data = (await response.json()) as { crops?: CropListItem[] };
    setCrops(data.crops ?? []);
  }, []);

  useEffect(() => {
    Promise.all([
      loadCrops(),
      fetch("/api/farms")
        .then((res) => res.json())
        .then((data: { farms?: FarmListItem[] }) => setFarms(data.farms ?? [])),
    ]).finally(() => setLoading(false));
  }, [loadCrops]);

  useEffect(() => {
    if (farms[0]?.id && form.farmIds.length === 0) {
      setForm((current) => ({ ...current, farmIds: [farms[0].id] }));
    }
  }, [farms, form.farmIds.length]);

  function toggleFarm(farmId: string) {
    setForm((current) => ({
      ...current,
      farmIds: current.farmIds.includes(farmId)
        ? current.farmIds.filter((id) => id !== farmId)
        : [...current.farmIds, farmId],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/crops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to register crop.");
      }

      setForm({ ...initialForm, farmIds: farms[0]?.id ? [farms[0].id] : [] });
      setIsOpen(false);
      setMessage("Crop registered successfully.");
      await loadCrops();
      onRegistered?.();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to register crop.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">Loading crops…</p>;
  }

  return (
    <>
      {!canRegister ? (
        <p className="form-hint admin-only-hint">
          Only administrators can register new crops. You can view and update existing crop records if
          your role allows it.
        </p>
      ) : null}

      {canRegister ? (
        <div className="section-toolbar">
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            <FiPlus aria-hidden="true" />
            {isOpen ? "Close form" : "Register crop"}
          </Button>
        </div>
      ) : null}

      {isOpen && canRegister ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Crop name
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Maize"
                required
              />
            </label>
            <fieldset className="farm-multi-select">
              <legend>Farms (select one or more)</legend>
              {farms.length === 0 ? (
                <p className="form-hint">
                  No farms yet. <Link href="/farms">Add a farm</Link> first.
                </p>
              ) : (
                farms.map((farm) => (
                  <label key={farm.id} className="auth-check">
                    <input
                      type="checkbox"
                      checked={form.farmIds.includes(farm.id)}
                      onChange={() => toggleFarm(farm.id)}
                    />
                    {farm.name}
                  </label>
                ))
              )}
            </fieldset>
            <label>
              Variety
              <input
                value={form.variety}
                onChange={(e) => setForm({ ...form, variety: e.target.value })}
                placeholder="Optional"
              />
            </label>
            <label>
              Category
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Grain, vegetable, etc."
              />
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting || form.farmIds.length === 0}>
            {isSubmitting ? "Saving…" : "Register crop"}
          </Button>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}

      <DataList
        rows={crops}
        rowKey={(crop) => crop.id}
        emptyMessage={
          canRegister
            ? "No crops yet. Register a crop and link it to a farm."
            : "No crops registered yet. Ask an administrator to add crops."
        }
        columns={[
          {
            key: "name",
            label: "Crop",
            render: (crop) => (
              <Link className="table-link" href={`/crops/${crop.id}`}>
                {crop.name}
              </Link>
            ),
          },
          { key: "farm", label: "Farm" },
          { key: "variety", label: "Variety", hideOnMobile: true },
          { key: "growthStage", label: "Stage", hideOnMobile: true },
          {
            key: "health",
            label: "Status",
            render: (crop) => (
              <span
                className={`status-pill ${crop.health === "Stable" || crop.health === "Harvested" ? "healthy" : "attention"}`}
              >
                {crop.health}
              </span>
            ),
          },
          {
            key: "details",
            label: "Details",
            render: (crop) => (
              <Button variant="table" href={`/crops/${crop.id}`}>
                Edit
              </Button>
            ),
          },
        ]}
      />
    </>
  );
}
