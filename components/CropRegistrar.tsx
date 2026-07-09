"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  FiActivity,
  FiCalendar,
  FiCheck,
  FiLayers,
  FiMapPin,
  FiPlus,
  FiTag,
} from "react-icons/fi";
import { usePermissions } from "../hooks/usePermissions";
import { parseJsonResponse, readApiResponse, toUserFetchError } from "../lib/api-response";
import type { CropListItem, FarmListItem } from "../lib/types";
import { AuthAlert } from "./AuthAlert";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { FormField } from "./FormField";
import { FormPanel } from "./FormPanel";
import { useLanguage } from "./LanguageSelector";

const growthStages = [
  "PLANNING",
  "PLANTED",
  "GERMINATION",
  "VEGETATIVE",
  "FLOWERING",
  "FRUITING",
  "MATURING",
  "HARVEST_READY",
  "HARVESTED",
  "POST_HARVEST",
] as const;

const healthStatuses = ["active", "planned", "failed", "completed"] as const;

type CropForm = {
  name: string;
  variety: string;
  category: string;
  growthStage: (typeof growthStages)[number];
  area: string;
  plantingDate: string;
  expectedHarvestDate: string;
  status: (typeof healthStatuses)[number];
  notes: string;
  farmIds: string[];
};

const initialForm: CropForm = {
  name: "",
  variety: "",
  category: "",
  growthStage: "PLANNING",
  area: "",
  plantingDate: "",
  expectedHarvestDate: "",
  status: "active",
  notes: "",
  farmIds: [],
};

type CropRegistrarProps = {
  onRegistered?: () => void;
};

export function CropRegistrar({ onRegistered }: CropRegistrarProps) {
  const { t } = useLanguage();
  const { can } = usePermissions();
  const canRegister = can("canRegisterCrops");
  const [crops, setCrops] = useState<CropListItem[]>([]);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CropForm, string>>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryOptions = useMemo(
    () => [
      { value: "", label: t("crops.category.select") },
      { value: "Grain", label: t("crops.category.grain") },
      { value: "Vegetable", label: t("crops.category.vegetable") },
      { value: "Fruit", label: t("crops.category.fruit") },
      { value: "Legume", label: t("crops.category.legume") },
      { value: "Root crop", label: t("crops.category.rootCrop") },
      { value: "Oilseed", label: t("crops.category.oilseed") },
      { value: "Forage", label: t("crops.category.forage") },
      { value: "Other", label: t("crops.category.other") },
    ],
    [t],
  );

  const healthOptions = useMemo(
    () => [
      { value: "active", label: t("crops.form.healthStable") },
      { value: "planned", label: t("crops.form.healthPlanning") },
      { value: "failed", label: t("crops.form.healthAtRisk") },
      { value: "completed", label: t("crops.form.healthHarvested") },
    ],
    [t],
  );

  const loadCrops = useCallback(async () => {
    const response = await fetch("/api/crops");
    const data = await parseJsonResponse<{ crops?: CropListItem[] }>(response);
    setCrops(data.crops ?? []);
  }, []);

  useEffect(() => {
    Promise.all([
      loadCrops(),
      fetch("/api/farms")
        .then((res) => parseJsonResponse<{ farms?: FarmListItem[] }>(res))
        .then((data) => setFarms(data.farms ?? [])),
    ]).finally(() => setLoading(false));
  }, [loadCrops]);

  useEffect(() => {
    if (farms[0]?.id && form.farmIds.length === 0 && isOpen) {
      setForm((current) => ({ ...current, farmIds: [farms[0].id] }));
    }
  }, [farms, form.farmIds.length, isOpen]);

  const allFarmIds = useMemo(() => farms.map((farm) => farm.id), [farms]);
  const allFarmsSelected = farms.length > 0 && form.farmIds.length === farms.length;

  function resetForm() {
    setForm({ ...initialForm, farmIds: farms[0]?.id ? [farms[0].id] : [] });
    setFieldErrors({});
    setError("");
  }

  function openForm() {
    resetForm();
    setIsOpen(true);
  }

  function closeForm() {
    setIsOpen(false);
    resetForm();
  }

  function toggleFarm(farmId: string) {
    setFieldErrors((current) => ({ ...current, farmIds: undefined }));
    setForm((current) => ({
      ...current,
      farmIds: current.farmIds.includes(farmId)
        ? current.farmIds.filter((id) => id !== farmId)
        : [...current.farmIds, farmId],
    }));
  }

  function selectAllFarms() {
    setFieldErrors((current) => ({ ...current, farmIds: undefined }));
    setForm((current) => ({ ...current, farmIds: [...allFarmIds] }));
  }

  function clearFarms() {
    setForm((current) => ({ ...current, farmIds: [] }));
  }

  function validateForm() {
    const nextErrors: Partial<Record<keyof CropForm, string>> = {};
    if (!form.name.trim()) {
      nextErrors.name = t("crops.validation.name");
    }
    if (form.farmIds.length === 0) {
      nextErrors.farmIds = t("crops.validation.farm");
    }
    if (form.area.trim()) {
      const area = Number(form.area);
      if (!Number.isFinite(area) || area <= 0) {
        nextErrors.area = t("crops.validation.area");
      }
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/crops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          variety: form.variety.trim() || undefined,
          category: form.category || undefined,
          farmIds: form.farmIds,
          growthStage: form.growthStage,
          area: form.area.trim() ? Number(form.area) : undefined,
          plantingDate: form.plantingDate || undefined,
          expectedHarvestDate: form.expectedHarvestDate || undefined,
          status: form.status,
          notes: form.notes.trim() || undefined,
        }),
      });

      await readApiResponse(response, t("crops.errors.registerFailed"));

      resetForm();
      setIsOpen(false);
      setMessage(t("crops.success.registered"));
      await loadCrops();
      onRegistered?.();
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, t("crops.errors.registerFailed")));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="form-loading" role="status">
        <span className="auth-spinner" aria-hidden="true" />
        {t("crops.loading")}
      </div>
    );
  }

  return (
    <>
      {!canRegister ? (
        <AuthAlert variant="info" title={t("crops.viewOnlyAlertTitle")}>
          {t("crops.viewOnlyAlertBody")}
        </AuthAlert>
      ) : null}

      {canRegister ? (
        <div className="section-toolbar">
          {!isOpen ? (
            <Button variant="primary" type="button" onClick={openForm}>
              <FiPlus aria-hidden="true" />
              {t("crops.register")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {isOpen && canRegister ? (
        <FormPanel
          title={t("crops.form.title")}
          description={t("crops.form.workspaceDescription")}
          onClose={closeForm}
          footer={
            <div className="form-actions">
              <button type="button" className="form-action-secondary" onClick={closeForm} disabled={isSubmitting}>
                {t("common.cancel")}
              </button>
              <Button variant="primary" type="submit" form="register-crop-form" disabled={isSubmitting}>
                {isSubmitting ? t("crops.registering") : t("crops.register")}
              </Button>
            </div>
          }
        >
          <form id="register-crop-form" className="register-crop-form" onSubmit={handleSubmit} noValidate>
            <section className="form-section">
              <h4 className="form-section-title">{t("crops.form.detailsSection")}</h4>
              <div className="form-section-grid">
                <FormField
                  label={t("crops.form.name")}
                  htmlFor="crop-name"
                  icon={<FiLayers />}
                  hint={t("crops.form.nameHint")}
                  required
                  error={fieldErrors.name}
                  className="form-section-span"
                >
                  <input
                    id="crop-name"
                    name="name"
                    value={form.name}
                    onChange={(event) => {
                      setFieldErrors((current) => ({ ...current, name: undefined }));
                      setForm({ ...form, name: event.target.value });
                    }}
                    placeholder={t("crops.form.namePlaceholder")}
                    autoComplete="off"
                    required
                    aria-invalid={Boolean(fieldErrors.name)}
                  />
                </FormField>

                <FormField
                  label={t("crops.form.category")}
                  htmlFor="crop-category"
                  icon={<FiTag />}
                  hint={t("crops.form.categoryHint")}
                >
                  <select
                    id="crop-category"
                    name="category"
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                  >
                    {categoryOptions.map((option) => (
                      <option key={option.value || "empty"} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  label={t("crops.form.variety")}
                  htmlFor="crop-variety"
                  hint={t("crops.form.varietyHint")}
                >
                  <input
                    id="crop-variety"
                    name="variety"
                    value={form.variety}
                    onChange={(event) => setForm({ ...form, variety: event.target.value })}
                    placeholder={t("crops.form.varietyPlaceholder")}
                    autoComplete="off"
                  />
                </FormField>
              </div>
            </section>

            <section className="form-section">
              <h4 className="form-section-title">{t("crops.form.trackingSection")}</h4>
              <p className="form-section-subtitle">{t("crops.form.trackingSectionDesc")}</p>
              <div className="form-section-grid">
                <FormField
                  label={t("crops.detail.growthStage")}
                  htmlFor="crop-growth-stage"
                  icon={<FiLayers />}
                  hint={t("crops.form.growthStageHint")}
                >
                  <select
                    id="crop-growth-stage"
                    name="growthStage"
                    value={form.growthStage}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        growthStage: event.target.value as CropForm["growthStage"],
                      })
                    }
                  >
                    {growthStages.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  label={t("crops.detail.area")}
                  htmlFor="crop-area"
                  hint={t("crops.form.areaHint")}
                  error={fieldErrors.area}
                >
                  <input
                    id="crop-area"
                    name="area"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.area}
                    onChange={(event) => {
                      setFieldErrors((current) => ({ ...current, area: undefined }));
                      setForm({ ...form, area: event.target.value });
                    }}
                    placeholder={t("crops.detail.areaPlaceholder")}
                    aria-invalid={Boolean(fieldErrors.area)}
                  />
                </FormField>

                <FormField
                  label={t("crops.detail.planted")}
                  htmlFor="crop-planted"
                  icon={<FiCalendar />}
                  hint={t("crops.form.plantedHint")}
                >
                  <input
                    id="crop-planted"
                    name="plantingDate"
                    type="date"
                    value={form.plantingDate}
                    onChange={(event) => setForm({ ...form, plantingDate: event.target.value })}
                  />
                </FormField>

                <FormField
                  label={t("crops.detail.harvestWindow")}
                  htmlFor="crop-harvest-window"
                  icon={<FiCalendar />}
                  hint={t("crops.form.harvestWindowHint")}
                >
                  <input
                    id="crop-harvest-window"
                    name="expectedHarvestDate"
                    type="date"
                    value={form.expectedHarvestDate}
                    onChange={(event) => setForm({ ...form, expectedHarvestDate: event.target.value })}
                  />
                </FormField>

                <FormField
                  label={t("crops.detail.health")}
                  htmlFor="crop-health"
                  icon={<FiActivity />}
                  hint={t("crops.form.healthHint")}
                >
                  <select
                    id="crop-health"
                    name="status"
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value as CropForm["status"],
                      })
                    }
                  >
                    {healthOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  label={t("common.notes")}
                  htmlFor="crop-notes"
                  hint={t("crops.form.notesHint")}
                  className="form-section-span"
                >
                  <textarea
                    id="crop-notes"
                    name="notes"
                    value={form.notes}
                    onChange={(event) => setForm({ ...form, notes: event.target.value })}
                    placeholder={t("crops.detail.notesPlaceholder")}
                    rows={3}
                  />
                </FormField>
              </div>
            </section>

            <section className="form-section">
              <div className="form-section-heading">
                <div>
                  <h4 className="form-section-title">{t("crops.form.farmAssignment")}</h4>
                  <p className="form-section-subtitle">{t("crops.form.farmAssignmentDesc")}</p>
                </div>
                {farms.length > 1 ? (
                  <div className="form-section-actions">
                    <button type="button" className="form-link-button" onClick={selectAllFarms} disabled={allFarmsSelected}>
                      {t("crops.form.selectAll")}
                    </button>
                    <button
                      type="button"
                      className="form-link-button"
                      onClick={clearFarms}
                      disabled={form.farmIds.length === 0}
                    >
                      {t("crops.form.clear")}
                    </button>
                  </div>
                ) : null}
              </div>

              {farms.length === 0 ? (
                <AuthAlert variant="info">{t("crops.form.noFarmsPageHint")}</AuthAlert>
              ) : (
                <div
                  className={`farm-chip-grid${fieldErrors.farmIds ? " has-error" : ""}`}
                  role="group"
                  aria-label={t("crops.form.selectFarmsAria")}
                  aria-invalid={Boolean(fieldErrors.farmIds)}
                >
                  {farms.map((farm) => {
                    const selected = form.farmIds.includes(farm.id);
                    return (
                      <label key={farm.id} className={`farm-chip${selected ? " is-selected" : ""}`}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleFarm(farm.id)}
                        />
                        <span className="farm-chip-icon" aria-hidden="true">
                          <FiMapPin />
                        </span>
                        <span className="farm-chip-label">
                          <strong>{farm.name}</strong>
                          {farm.region ? <span>{farm.region}</span> : null}
                        </span>
                        {selected ? (
                          <span className="farm-chip-check" aria-hidden="true">
                            <FiCheck />
                          </span>
                        ) : null}
                      </label>
                    );
                  })}
                </div>
              )}

              {fieldErrors.farmIds ? (
                <span className="form-field-error" role="alert">
                  {fieldErrors.farmIds}
                </span>
              ) : null}
            </section>

            {error ? (
              <AuthAlert variant="error" title={t("crops.errors.registerFailedTitle")}>
                {error}
              </AuthAlert>
            ) : null}
          </form>
        </FormPanel>
      ) : null}

      {message ? <AuthAlert variant="success">{message}</AuthAlert> : null}

      <DataList
        rows={crops}
        rowKey={(crop) => crop.id}
        emptyMessage={
          canRegister ? t("crops.empty.register") : t("crops.empty.viewOnly")
        }
        columns={[
          {
            key: "name",
            label: t("crops.table.crop"),
            render: (crop) => (
              <Link className="table-link" href={`/crops/${crop.id}`}>
                {crop.name}
              </Link>
            ),
          },
          { key: "farm", label: t("crops.table.farm") },
          { key: "variety", label: t("crops.table.variety"), hideOnMobile: true },
          { key: "growthStage", label: t("crops.table.stage"), hideOnMobile: true },
          {
            key: "health",
            label: t("crops.table.status"),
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
            label: t("common.details"),
            render: (crop) => (
              <Button variant="table" href={`/crops/${crop.id}`}>
                {t("common.edit")}
              </Button>
            ),
          },
        ]}
      />
    </>
  );
}
