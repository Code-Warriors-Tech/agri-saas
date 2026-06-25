"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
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
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [draft, setDraft] = useState(defaultPreferences);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/notifications/preferences")
      .then((res) => res.json())
      .then((data: { preferences?: NotificationPreferences }) => {
        if (data.preferences) {
          setPreferences(data.preferences);
          setDraft(data.preferences);
        }
      })
      .catch(() => undefined);
  }, []);

  const deliverySummary = useMemo(
    () => preferences.deliveryModes.map((mode) => t(deliveryModeKeys[mode as keyof typeof deliveryModeKeys] ?? mode)).join(", "),
    [preferences.deliveryModes, t],
  );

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
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
        notification?: unknown;
      };

      if (!response.ok) {
        throw new Error(data.error ?? t("notifications.errors.updateFailed"));
      }

      if (!data.success && !data.notification) {
        throw new Error(data.error ?? t("notifications.errors.updateFailed"));
      }

      setPreferences(draft);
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
        <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
          {t("notifications.edit")}
        </Button>
      </div>

      {isOpen ? (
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
