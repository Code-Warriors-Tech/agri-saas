"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { usePermissions } from "../hooks/usePermissions";
import type { FarmListItem } from "../lib/types";
import { Button } from "./Button";
import { DataList } from "./DataList";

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

  const loadEquipment = useCallback(async () => {
    const response = await fetch("/api/equipment");
    const data = (await response.json()) as { equipment?: EquipmentItem[] };
    setEquipment(data.equipment ?? []);
  }, []);

  useEffect(() => {
    Promise.all([
      loadEquipment(),
      fetch("/api/farms")
        .then((res) => res.json())
        .then((data: { farms?: FarmListItem[] }) => setFarms(data.farms ?? [])),
    ]).finally(() => setLoading(false));
  }, [loadEquipment]);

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
        throw new Error(data.error ?? "Unable to register equipment.");
      }

      setForm({ ...initialForm, farmId: farms[0]?.id ?? "" });
      setIsOpen(false);
      setMessage("Equipment registered successfully.");
      await loadEquipment();
      onRegistered?.();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to register equipment."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return <p className="form-hint">Loading equipment…</p>;
  }

  return (
    <>
      {!canRegister ? (
        <p className="form-hint admin-only-hint">
          Only administrators can register new equipment. You can view machinery records across your
          farms.
        </p>
      ) : null}

      {canRegister ? (
        <div className="section-toolbar">
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            <FiPlus aria-hidden="true" />
            {isOpen ? "Close form" : "Register equipment"}
          </Button>
        </div>
      ) : null}

      {isOpen && canRegister ? (
        <form className="farm-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Equipment name
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Tractor A"
                required
              />
            </label>
            <label>
              Type
              <input
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                placeholder="tractor, harvester, irrigator"
                required
              />
            </label>
            <label>
              Farm
              <select
                value={form.farmId}
                onChange={(e) => setForm({ ...form, farmId: e.target.value })}
                required
              >
                <option value="">Select farm</option>
                {farms.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Model
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="Optional"
              />
            </label>
            <label>
              Serial number
              <input
                value={form.serialNumber}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                placeholder="Optional"
              />
            </label>
            <label>
              Status
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="available">Available</option>
                <option value="in_use">In use</option>
                <option value="maintenance">Maintenance</option>
                <option value="broken">Broken</option>
              </select>
            </label>
            <label>
              Condition
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
              >
                <option value="new">New</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </label>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Register equipment"}
          </Button>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}

      <DataList
        rows={equipment}
        rowKey={(item) => item.id}
        emptyMessage={
          canRegister
            ? "No equipment yet. Register machinery tied to a farm."
            : "No equipment registered yet. Ask an administrator to add equipment."
        }
        columns={[
          { key: "name", label: "Equipment" },
          { key: "type", label: "Type", hideOnMobile: true },
          { key: "farm", label: "Farm", hideOnMobile: true },
          {
            key: "status",
            label: "Status",
            render: (item) => (
              <span className={`status-pill ${item.status === "maintenance" ? "attention" : "healthy"}`}>
                {item.status}
              </span>
            ),
          },
          { key: "condition", label: "Condition", hideOnMobile: true },
          { key: "service", label: "Next service" },
        ]}
      />
    </>
  );
}
