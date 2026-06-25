"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";
import { PASSWORD_MIN_LENGTH } from "../lib/password-policy";
import { parseJsonResponse, readApiResponse, toUserFetchError } from "../lib/api-response";

function getPasswordValidationError(
  t: (key: string, params?: Record<string, string | number>) => string,
  password: string,
): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return t("auth.password.minLength", { min: PASSWORD_MIN_LENGTH });
  }
  if (!/[a-z]/.test(password)) {
    return t("auth.password.lowercase");
  }
  if (!/[A-Z]/.test(password)) {
    return t("auth.password.uppercase");
  }
  if (!/[0-9]/.test(password)) {
    return t("auth.password.number");
  }
  return null;
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "invalid">("loading");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setStatus("invalid");
      setError(t("auth.reset.missingToken"));
      return;
    }

    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await parseJsonResponse<{ error?: string }>(res);
          throw new Error(data.error ?? t("auth.reset.invalid"));
        }
        setStatus("ready");
      })
      .catch((caughtError: unknown) => {
        setStatus("invalid");
        setError(toUserFetchError(caughtError, t("auth.reset.invalid")));
      });
  }, [token, t]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const passwordError = getPasswordValidationError(t, password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.reset.passwordMismatch"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      await readApiResponse<{ message?: string; error?: string }>(
        response,
        t("auth.reset.errorReset"),
      );

      router.replace("/login?reset=success");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, t("auth.reset.errorResetRetry")));
      setIsSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="auth-status" role="status">
        <span className="auth-spinner" aria-hidden="true" />
        {t("auth.reset.validating")}
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <>
        <AuthAlert variant="error">{error || t("auth.reset.invalid")}</AuthAlert>
        <Button className="auth-submit" variant="primary" href="/forgot-password" fullWidth>
          {t("auth.reset.requestNewLink")}
        </Button>
      </>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthField label={t("auth.newPassword")} htmlFor="reset-password" required unwrapped>
        <PasswordInput
          id="reset-password"
          name="password"
          autoComplete="new-password"
          placeholder={t("auth.signup.passwordPlaceholder")}
          required
          minLength={12}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </AuthField>
      <PasswordStrength password={password} />

      <AuthField label={t("auth.confirmPassword")} htmlFor="reset-password-confirm" required unwrapped>
        <PasswordInput
          id="reset-password-confirm"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder={t("auth.confirmPasswordPlaceholder")}
          required
          minLength={12}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </AuthField>

      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

      <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
        {isSubmitting ? t("auth.reset.submitting") : t("auth.reset.submit")}
      </Button>
    </form>
  );
}
