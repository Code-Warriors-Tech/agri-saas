"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Button } from "./Button";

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

const deliveryOptions = ["Email", "SMS", "WhatsApp", "In-app"];

export function NotificationSettings() {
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
        throw new Error(data.error ?? "Unable to update notifications.");
      }

      if (!data.success && !data.notification) {
        throw new Error(data.error ?? "Unable to update notifications.");
      }

      setPreferences(draft);
      setMessage(data.message ?? "Notification preferences updated.");
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update notifications.");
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
          <strong>Notifications</strong>
          <p>
            {enabledCount} alert types enabled via {preferences.deliveryModes.join(", ")}.
          </p>
        </div>
        <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
          Edit notifications
        </Button>
      </div>

      {isOpen ? (
        <form className="notification-form" onSubmit={handleSubmit}>
          <div className="toggle-list">
            <label className="toggle-row">
              <span>
                <strong>Irrigation alerts</strong>
                <em>Moisture and watering reminders.</em>
              </span>
              <input
                type="checkbox"
                checked={draft.irrigation}
                onChange={(event) => setDraft({ ...draft, irrigation: event.target.checked })}
              />
            </label>

            <label className="toggle-row">
              <span>
                <strong>Harvest alerts</strong>
                <em>Readiness windows and harvest tasks.</em>
              </span>
              <input type="checkbox" checked={draft.harvest} onChange={(event) => setDraft({ ...draft, harvest: event.target.checked })} />
            </label>

            <label className="toggle-row">
              <span>
                <strong>Inventory alerts</strong>
                <em>Seed, fertilizer, and equipment updates.</em>
              </span>
              <input
                type="checkbox"
                checked={draft.inventory}
                onChange={(event) => setDraft({ ...draft, inventory: event.target.checked })}
              />
            </label>
          </div>

          <fieldset className="delivery-field">
            <legend>Notification channels (select all that apply)</legend>
            <div className="delivery-mode-grid">
              {deliveryOptions.map((mode) => (
                <label key={mode} className="auth-check">
                  <input
                    type="checkbox"
                    checked={draft.deliveryModes.includes(mode)}
                    onChange={() => toggleDeliveryMode(mode)}
                  />
                  {mode}
                </label>
              ))}
            </div>
          </fieldset>

          {error ? <p className="form-error">{error}</p> : null}

          <div className="form-actions">
            <Button type="button" onClick={cancelEdit}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting || draft.deliveryModes.length === 0}>
              {isSubmitting ? "Saving..." : "Save notifications"}
            </Button>
          </div>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
