"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FiBriefcase, FiMail, FiUser } from "react-icons/fi";
import { PASSWORD_MIN_LENGTH } from "../lib/password-policy";
import { parseJsonResponse, toUserFetchError } from "../lib/api-response";
import { useAuth } from "./AuthProvider";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { useLanguage } from "./LanguageSelector";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";

type InvitePreview = {
  maskedEmail: string;
  roleLabel: string;
  organizationName: string;
};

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

export function SignupForm({ showGoogleOAuth = false }: { showGoogleOAuth?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const { signup } = useAuth();
  const { t } = useLanguage();
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [inviteLoading, setInviteLoading] = useState(!!inviteToken);

  useEffect(() => {
    if (!inviteToken) {
      setInviteLoading(false);
      return;
    }

    fetch(`/api/invitations/${encodeURIComponent(inviteToken)}`)
      .then((res) => parseJsonResponse<InvitePreview & { error?: string }>(res))
      .then((data) => {
        if (data.error || !data.maskedEmail) {
          setError(data.error ?? t("auth.signup.inviteInvalid"));
          return;
        }
        setInvitePreview(data);
      })
      .catch(() => setError(t("auth.signup.inviteLoadFailed")))
      .finally(() => setInviteLoading(false));
  }, [inviteToken, t]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "");
    const organizationName = String(formData.get("organization") ?? "");
    const email = String(formData.get("email") ?? "");

    const passwordError = getPasswordValidationError(t, password);
    if (!name.trim() || !email.trim() || passwordError) {
      setError(passwordError ?? t("auth.signup.validationRequired"));
      setIsSubmitting(false);
      return;
    }

    if (!inviteToken && !organizationName.trim()) {
      setError(t("auth.signup.validationOrg"));
      setIsSubmitting(false);
      return;
    }

    try {
      const result = await signup({
        name,
        organizationName: inviteToken ? undefined : organizationName,
        email,
        password,
        inviteToken: inviteToken ?? undefined,
      });

      if (result.requiresVerification) {
        router.replace(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
        return;
      }

      router.replace("/dashboard");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, t("auth.signup.errorRetry")));
      setIsSubmitting(false);
    }
  }

  if (inviteLoading) {
    return (
      <div className="auth-status" role="status">
        <span className="auth-spinner" aria-hidden="true" />
        {t("auth.signup.loadingInvite")}
      </div>
    );
  }

  return (
    <>
      {invitePreview ? (
        <AuthAlert variant="info" title={t("auth.signup.inviteTitle")}>
          {t("auth.signup.inviteBody", {
            org: invitePreview.organizationName,
            role: invitePreview.roleLabel,
            email: invitePreview.maskedEmail,
          })}
        </AuthAlert>
      ) : null}

      {showGoogleOAuth && !inviteToken ? (
        <div className="auth-social">
          <GoogleSignInButton label={t("auth.google.signUp")} />
          <div className="auth-divider" role="presentation">
            <span>{t("auth.signup.orEmail")}</span>
          </div>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form-grid">
          <AuthField label={t("auth.fullName")} htmlFor="signup-name" icon={<FiUser aria-hidden="true" />} required>
            <input
              id="signup-name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder={t("auth.signup.namePlaceholder")}
              required
            />
          </AuthField>

          {!inviteToken ? (
            <AuthField
              label={t("auth.organization")}
              htmlFor="signup-org"
              icon={<FiBriefcase aria-hidden="true" />}
              hint={t("auth.signup.organizationHint")}
              required
            >
              <input
                id="signup-org"
                type="text"
                name="organization"
                autoComplete="organization"
                placeholder={t("auth.signup.orgPlaceholder")}
                required
              />
            </AuthField>
          ) : null}

          <AuthField label={t("auth.email")} htmlFor="signup-email" icon={<FiMail aria-hidden="true" />} required>
            <input
              id="signup-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              required
            />
          </AuthField>

          <div className="auth-form-grid-span">
            <AuthField
              label={t("auth.password")}
              htmlFor="signup-password"
              hint={t("auth.signup.passwordHint")}
              required
              unwrapped
            >
              <PasswordInput
                id="signup-password"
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
          </div>
        </div>

        <label className="auth-check auth-terms">
          <input type="checkbox" name="terms" required />
          <span>{t("auth.signup.termsConsent")}</span>
        </label>

        {error ? (
          <AuthAlert variant="error" title={t("auth.signup.errorTitle")}>
            {error}
          </AuthAlert>
        ) : null}

        <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
          {isSubmitting
            ? t("auth.signup.submitting")
            : inviteToken
              ? t("auth.signup.submitJoin")
              : t("auth.signup.submit")}
        </Button>
      </form>
    </>
  );
}
