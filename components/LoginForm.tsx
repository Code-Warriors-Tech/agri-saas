"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FiMail } from "react-icons/fi";
import { useAuth } from "./AuthProvider";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { useLanguage } from "./LanguageSelector";
import { PasswordInput } from "./PasswordInput";
import { EMAIL_NOT_VERIFIED_MESSAGE, mapLoginError } from "../lib/auth-messages";

export function LoginForm({ showGoogleOAuth = false }: { showGoogleOAuth?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const passwordReset = searchParams.get("reset") === "success";
  const emailVerified = searchParams.get("verified") === "success";
  const { login } = useAuth();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (!email.trim() || !password.trim()) {
      setError(t("auth.login.validationRequired"));
      setIsSubmitting(false);
      return;
    }

    try {
      await login({ email, password });
      router.replace("/dashboard");
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : t("auth.login.errorSignIn");
      const mapped = mapLoginError(message);
      if (mapped === EMAIL_NOT_VERIFIED_MESSAGE) {
        router.replace(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
        return;
      }
      setError(mapped);
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {passwordReset ? (
        <AuthAlert variant="success">{t("auth.login.passwordResetSuccess")}</AuthAlert>
      ) : null}
      {emailVerified ? (
        <AuthAlert variant="success">{t("auth.login.emailVerifiedSuccess")}</AuthAlert>
      ) : null}
      {showGoogleOAuth ? (
        <div className="auth-social">
          <GoogleSignInButton />
          <div className="auth-divider" role="presentation">
            <span>{t("auth.login.orEmail")}</span>
          </div>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField label={t("auth.email")} htmlFor="login-email" icon={<FiMail aria-hidden="true" />} required>
          <input
            id="login-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            required
            aria-invalid={Boolean(error)}
          />
        </AuthField>

        <AuthField label={t("auth.password")} htmlFor="login-password" required unwrapped>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder={t("auth.passwordPlaceholder")}
            required
            aria-invalid={Boolean(error)}
          />
        </AuthField>

        <div className="auth-options">
          <label className="auth-check">
            <input type="checkbox" name="remember" />
            {t("auth.rememberMe")}
          </label>
          <Link href="/forgot-password">{t("auth.forgotPassword")}</Link>
        </div>

        {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

        <Button className="auth-submit" variant="primary" type="submit" disabled={isSubmitting} fullWidth>
          {isSubmitting ? t("auth.signingIn") : t("signIn")}
        </Button>
      </form>
    </>
  );
}
