"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";
import { PasswordInput } from "./PasswordInput";

type ChangePasswordFormProps = {
  className?: string;
};

export function ChangePasswordForm({ className }: ChangePasswordFormProps) {
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError(t("settings.password.mismatch"));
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
        throw new Error(data.error ?? t("settings.password.failed"));
      }

      setMessage(data.message ?? t("settings.password.success"));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : t("settings.password.failed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={className}>
      <p className="form-hint">{t("settings.password.hint")}</p>
      <form className="change-password-form" onSubmit={handleSubmit}>
        <label>
          {t("settings.password.current")}
          <PasswordInput
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />
        </label>
        <label>
          {t("settings.password.new")}
          <PasswordInput
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />
        </label>
        <label>
          {t("settings.password.confirm")}
          <PasswordInput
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
            {isSubmitting ? t("settings.password.updating") : t("settings.password.submit")}
          </Button>
        </div>
      </form>
      <p className="form-hint">
        {t("settings.password.forgotPrefix")}{" "}
        <Link href="/forgot-password">{t("settings.password.forgotLink")}</Link>
      </p>
    </div>
  );
}
