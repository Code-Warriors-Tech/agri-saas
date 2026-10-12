"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { FiShield, FiExternalLink } from "react-icons/fi";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { MfaSettings } from "./MfaSettings";
import { useLanguage } from "./LanguageSelector";
import { getRoleLabel, getRoleSummary } from "../lib/i18n";

export function SuperAdminSettings() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError(t("settings.superAdmin.passwordMismatch"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await response.json()) as { success?: boolean; message?: string; error?: string };

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? t("settings.superAdmin.passwordFailed"));
      }

      setMessage(data.message ?? t("settings.superAdmin.passwordSuccess"));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : t("settings.superAdmin.passwordFailed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const capabilities = [
    t("settings.superAdmin.capability.users"),
    t("settings.superAdmin.capability.organizations"),
    t("settings.superAdmin.capability.subscriptions"),
    t("settings.superAdmin.capability.support"),
  ];

  return (
    <div className="super-admin-settings">
      <section className="section super-admin-settings-hero">
        <div className="super-admin-settings-badge" aria-hidden="true">
          <FiShield />
        </div>
        <div>
          <h2>{t("settings.superAdmin.accountTitle")}</h2>
          <p>{getRoleSummary(locale, "SUPER_ADMIN")}</p>
        </div>
      </section>

      <section className="section">
        <h2>{t("settings.superAdmin.profileTitle")}</h2>
        <dl className="data-card-list">
          <div className="data-card">
            <div className="data-card-row">
              <dt className="data-card-label">{t("settings.superAdmin.name")}</dt>
              <dd className="data-card-value">{user?.name ?? "—"}</dd>
            </div>
          </div>
          <div className="data-card">
            <div className="data-card-row">
              <dt className="data-card-label">{t("settings.superAdmin.email")}</dt>
              <dd className="data-card-value">{user?.email ?? "—"}</dd>
            </div>
          </div>
          <div className="data-card">
            <div className="data-card-row">
              <dt className="data-card-label">{t("settings.superAdmin.role")}</dt>
              <dd className="data-card-value">{getRoleLabel(locale, "SUPER_ADMIN")}</dd>
            </div>
          </div>
        </dl>
      </section>

      <section className="section">
        <h2>{t("settings.superAdmin.platformTitle")}</h2>
        <p className="form-hint">{t("settings.superAdmin.platformHint")}</p>
        <ul className="plan-features">
          {capabilities.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="form-actions">
          <Button href="/admin" variant="primary">
            {t("settings.superAdmin.openConsole")}
            <FiExternalLink aria-hidden="true" />
          </Button>
        </div>
      </section>

      <section className="section">
        <h2>{t("settings.superAdmin.securityTitle")}</h2>
        <p className="form-hint">{t("settings.superAdmin.securityHint")}</p>

        <div className="super-admin-mfa">
          <h3>{t("settings.mfa.title")}</h3>
          <p className="form-hint">{t("settings.mfa.hint")}</p>
          <MfaSettings />
        </div>

        <form className="super-admin-password-form" onSubmit={handlePasswordSubmit}>
          <label>
            {t("settings.superAdmin.currentPassword")}
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </label>
          <label>
            {t("settings.superAdmin.newPassword")}
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </label>
          <label>
            {t("settings.superAdmin.confirmPassword")}
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </label>

          {error ? <p className="form-error">{error}</p> : null}
          {message ? <p className="form-success">{message}</p> : null}

          <div className="form-actions">
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("settings.superAdmin.updatingPassword") : t("settings.superAdmin.updatePassword")}
            </Button>
          </div>
        </form>
        <p className="form-hint">
          {t("settings.superAdmin.forgotPassword")}{" "}
          <Link href="/forgot-password">{t("settings.superAdmin.resetLink")}</Link>
        </p>
      </section>
    </div>
  );
}
