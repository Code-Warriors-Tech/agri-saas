"use client";

import { type FormEvent, useState } from "react";
import type { Farm } from "../lib/demo-data";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";
import { FarmList } from "./FarmList";
import { ReadOnlyBanner } from "./ReadOnlyBanner";

type FarmForm = {
  name: string;
  region: string;
  status: string;
  crops: string;
  farmSize: string;
  soilType: string;
  irrigationStatus: string;
  coordinates: string;
};

const initialForm: FarmForm = {
  name: "",
  region: "",
  status: "Healthy",
  crops: "",
  farmSize: "",
  soilType: "Loam",
  irrigationStatus: "Active",
  coordinates: "",
};

export function FarmManager({ initialFarms }: { initialFarms: Farm[] }) {
  const { can } = usePermissions();
  const canManage = can("canManageFarms");
  const [farms, setFarms] = useState(initialFarms);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          crops: form.crops.split(","),
        }),
      });

      const data = (await response.json()) as { farm?: Farm; error?: string };

      if (!response.ok || !data.farm) {
        throw new Error(data.error ?? "Unable to add farm.");
      }

      const enrichedFarm: Farm = {
        ...(data.farm as Farm),
        crops: form.crops ? form.crops.split(",").map((crop) => crop.trim()) : [],
        area: form.farmSize || "—",
        soilType: form.soilType,
        manager: "Unassigned",
        lastInspection: "Not scheduled",
      };

      setFarms((current) => [...current, enrichedFarm]);
      setForm(initialForm);
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to add farm.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <ReadOnlyBanner />

      <div className="section-header">
        <div>
          <h2>Farms & fields</h2>
          <p>Create farm profiles, assign plots, and track soil and irrigation status.</p>
        </div>
        {canManage ? (
          <Button variant="primary" type="button" onClick={() => setIsOpen(true)}>
            Add farm profile
          </Button>
        ) : null}
      </div>

      {isOpen && canManage ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Farm name
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </label>
            <label>
              Region / location
              <input value={form.region} onChange={(event) => setForm({ ...form, region: event.target.value })} required />
            </label>
            <label>
              Farm size
              <input
                value={form.farmSize}
                onChange={(event) => setForm({ ...form, farmSize: event.target.value })}
                placeholder="e.g. 15 hectares"
              />
            </label>
            <label>
              Soil type
              <select value={form.soilType} onChange={(event) => setForm({ ...form, soilType: event.target.value })}>
                <option>Loam</option>
                <option>Clay</option>
                <option>Sandy loam</option>
                <option>Silty clay</option>
                <option>Peat</option>
              </select>
            </label>
            <label>
              Irrigation status
              <select
                value={form.irrigationStatus}
                onChange={(event) => setForm({ ...form, irrigationStatus: event.target.value })}
              >
                <option>Active</option>
                <option>Scheduled</option>
                <option>Needs maintenance</option>
                <option>Offline</option>
              </select>
            </label>
            <label>
              GPS coordinates
              <input
                value={form.coordinates}
                onChange={(event) => setForm({ ...form, coordinates: event.target.value })}
                placeholder="lat, long"
              />
            </label>
            <label>
              Operational status
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option>Healthy</option>
                <option>Needs irrigation</option>
                <option>Harvest ready</option>
                <option>Needs attention</option>
              </select>
            </label>
            <label>
              Assigned crops
              <input
                value={form.crops}
                onChange={(event) => setForm({ ...form, crops: event.target.value })}
                placeholder="Maize, Rice, Cassava"
              />
            </label>
          </div>

          {error ? <p className="form-error">{error}</p> : null}

          <div className="form-actions">
            <Button type="button" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save farm profile"}
            </Button>
          </div>
        </form>
      ) : null}

      <FarmList farms={farms} />
    </>
  );
}
