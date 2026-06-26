"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

type NotificationPreferences = {
  irrigation: boolean;
  harvest: boolean;
  inventory: boolean;
  deliveryModes: string[];
};

const defaultPreferences: NotificationPreferences = {
  irrigation: true,
  harvest: true,
  inventory: false,
  deliveryModes: ["Email", "In-app"],
};

const deliveryOptions = ["Email", "SMS", "WhatsApp", "In-app"] as const;

const deliveryModeKeys: Record<(typeof deliveryOptions)[number], string> = {
  Email: "notifications.channels.email",
  SMS: "notifications.channels.sms",
  WhatsApp: "notifications.channels.whatsapp",
  "In-app": "notifications.channels.inApp",
};

export function NotificationSettings({ onSaved }: { onSaved?: () => void }) {
  const { t } = useLanguage();
  const { can } = usePermissions();
  const canManage = can("canManageNotificationPreferences");
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [draft, setDraft] = useState(defaultPreferences);
  const [phone, setPhone] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/notifications/preferences")
      .then((res) => res.json())
      .then((data: { preferences?: NotificationPreferences; phone?: string }) => {
        if (data.preferences) {
          setPreferences(data.preferences);
          setDraft(data.preferences);
        }
        if (typeof data.phone === "string") {
          setPhone(data.phone);
          setDraftPhone(data.phone);
        }
      })
      .catch(() => undefined);
  }, []);

  const deliverySummary = useMemo(
    () => preferences.deliveryModes.map((mode) => t(deliveryModeKeys[mode as keyof typeof deliveryModeKeys] ?? mode)).join(", "),
    [preferences.deliveryModes, t],
  );

  const needsPhone = draft.deliveryModes.includes("SMS") || draft.deliveryModes.includes("WhatsApp");

  function toggleDeliveryMode(mode: string) {
    setDraft((current) => ({
      ...current,
      deliveryModes: current.deliveryModes.includes(mode)
        ? current.deliveryModes.filter((item) => item !== mode)
        : [...current.deliveryModes, mode],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, phone: draftPhone }),
      });
      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
        preferences?: NotificationPreferences;
        phone?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? t("notifications.errors.updateFailed"));
      }

      if (data.preferences) {
        setPreferences(data.preferences);
        setDraft(data.preferences);
      }
      if (typeof data.phone === "string") {
        setPhone(data.phone);
        setDraftPhone(data.phone);
      }
      setMessage(data.message ?? t("notifications.success"));
      setIsOpen(false);
      onSaved?.();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("notifications.errors.updateFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  function cancelEdit() {
    setDraft(preferences);
    setDraftPhone(phone);
    setError("");
    setIsOpen(false);
  }

  const enabledCount = [preferences.irrigation, preferences.harvest, preferences.inventory].filter(Boolean).length;

  return (
    <div className="notification-settings">
      <div className="subscription-summary">
        <div>
          <strong>{t("notifications.title")}</strong>
          <p>{t("notifications.summary", { count: enabledCount, channels: deliverySummary })}</p>
        </div>
        <Button
          variant="primary"
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          disabled={!canManage}
        >
          {t("notifications.edit")}
        </Button>
      </div>

      {isOpen && canManage ? (
        <form className="notification-form" onSubmit={handleSubmit}>
          <div className="toggle-list">
            <label className="toggle-row">
              <span>
                <strong>{t("notifications.types.irrigation")}</strong>
                <em>{t("notifications.types.irrigationDesc")}</em>
              </span>
              <input
                type="checkbox"
                checked={draft.irrigation}
                onChange={(event) => setDraft({ ...draft, irrigation: event.target.checked })}
              />
            </label>

            <label className="toggle-row">
              <span>
                <strong>{t("notifications.types.harvest")}</strong>
                <em>{t("notifications.types.harvestDesc")}</em>
              </span>
              <input type="checkbox" checked={draft.harvest} onChange={(event) => setDraft({ ...draft, harvest: event.target.checked })} />
            </label>

            <label className="toggle-row">
              <span>
                <strong>{t("notifications.types.inventory")}</strong>
                <em>{t("notifications.types.inventoryDesc")}</em>
              </span>
              <input
                type="checkbox"
                checked={draft.inventory}
                onChange={(event) => setDraft({ ...draft, inventory: event.target.checked })}
              />
            </label>
          </div>

          <fieldset className="delivery-field">
            <legend>{t("notifications.channelsLegend")}</legend>
            <div className="delivery-mode-grid">
              {deliveryOptions.map((mode) => (
                <label key={mode} className="auth-check">
                  <input
                    type="checkbox"
                    checked={draft.deliveryModes.includes(mode)}
                    onChange={() => toggleDeliveryMode(mode)}
                  />
                  {t(deliveryModeKeys[mode])}
                </label>
              ))}
            </div>
          </fieldset>

          {needsPhone ? (
            <label className="notification-phone-field">
              {t("notifications.phoneLabel")}
              <input
                type="tel"
                value={draftPhone}
                onChange={(event) => setDraftPhone(event.target.value)}
                placeholder={t("notifications.phonePlaceholder")}
                required
              />
              <span className="form-hint">{t("notifications.phoneHint")}</span>
            </label>
          ) : null}

          {error ? <p className="form-error">{error}</p> : null}

          <div className="form-actions">
            <Button type="button" onClick={cancelEdit}>
              {t("common.cancel")}
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting || draft.deliveryModes.length === 0}>
              {isSubmitting ? t("notifications.saving") : t("notifications.save")}
            </Button>
          </div>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
