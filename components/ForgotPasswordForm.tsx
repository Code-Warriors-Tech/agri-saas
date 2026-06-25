"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { FiMail } from "react-icons/fi";
import { readApiResponse, toUserFetchError } from "../lib/api-response";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

export function ForgotPasswordForm() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await readApiResponse<{ message?: string; error?: string }>(
        response,
        t("auth.forgot.errorSend"),
      );

      setMessage(data.message ?? t("auth.forgot.success"));
      setEmail("");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, t("auth.forgot.errorRetry")));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthField label={t("auth.email")} htmlFor="forgot-email" icon={<FiMail aria-hidden="true" />} required>
        <input
          id="forgot-email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t("auth.emailPlaceholder")}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </AuthField>

      {message ? <AuthAlert variant="success">{message}</AuthAlert> : null}
      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

      <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
        {isSubmitting ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
      </Button>

      <p className="form-hint">
        {t("auth.forgot.hintPrefix")}{" "}
        <Link href="/login">{t("auth.forgot.footerLink")}</Link>.
      </p>
    </form>
  );
}
