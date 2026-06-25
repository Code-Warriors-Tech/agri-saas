"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FiMail } from "react-icons/fi";
import { readApiResponse, toUserFetchError } from "../lib/api-response";
import { EMAIL_OTP_LENGTH, normalizeOtpInput } from "../lib/email-otp";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

const RESEND_COOLDOWN_SEC = 60;

type VerifyEmailOtpFormProps = {
  initialEmail?: string;
  onVerified?: () => void;
};

export function VerifyEmailOtpForm({ initialEmail = "", onVerified }: VerifyEmailOtpFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const emailFromQuery = searchParams.get("email")?.trim().toLowerCase() ?? "";
  const [email, setEmail] = useState(initialEmail || emailFromQuery);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const sendOtp = useCallback(
    async (targetEmail: string, silent = false) => {
      const normalized = targetEmail.trim().toLowerCase();
      if (!normalized) {
        setError(t("auth.verify.validationEmail"));
        return;
      }

      setError("");
      if (!silent) {
        setMessage("");
      }
      setIsSending(true);

      try {
        const response = await fetch("/api/auth/send-verification", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalized }),
        });

        const data = await readApiResponse<{ message?: string; error?: string }>(
          response,
          t("auth.verify.errorSendCode"),
        );

        setMessage(data.message ?? t("auth.verify.codeSent"));
        setResendIn(RESEND_COOLDOWN_SEC);
      } catch (caughtError) {
        setError(toUserFetchError(caughtError, t("auth.verify.errorSendCode")));
      } finally {
        setIsSending(false);
      }
    },
    [t],
  );

  useEffect(() => {
    if (!emailFromQuery) {
      return;
    }
    setEmail(emailFromQuery);
    void sendOtp(emailFromQuery, true);
  }, [emailFromQuery, sendOtp]);

  useEffect(() => {
    if (resendIn <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setResendIn((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resendIn]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    const normalizedEmail = email.trim().toLowerCase();
    const code = normalizeOtpInput(otp);

    if (!normalizedEmail) {
      setError(t("auth.verify.validationEmail"));
      setIsSubmitting(false);
      return;
    }

    if (code.length !== EMAIL_OTP_LENGTH) {
      setError(t("auth.verify.validationCode", { digits: EMAIL_OTP_LENGTH }));
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, code }),
      });

      const data = await readApiResponse<{ message?: string; error?: string }>(
        response,
        t("auth.verify.legacyFailed"),
      );

      setMessage(data.message ?? t("auth.verify.legacySuccess"));
      onVerified?.();
      router.replace("/login?verified=success");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, t("auth.verify.legacyFailedRetry")));
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthField label={t("auth.email")} htmlFor="verify-email" icon={<FiMail aria-hidden="true" />} required>
        <input
          id="verify-email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t("auth.emailPlaceholder")}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          readOnly={Boolean(emailFromQuery)}
          required
        />
      </AuthField>

      <AuthField
        label={t("auth.verify.codeLabel")}
        htmlFor="verify-otp"
        hint={t("auth.verify.codeHint", { digits: EMAIL_OTP_LENGTH })}
        required
      >
        <input
          id="verify-otp"
          type="text"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          maxLength={EMAIL_OTP_LENGTH}
          value={otp}
          onChange={(event) => setOtp(normalizeOtpInput(event.target.value))}
          className="auth-otp-input"
          required
        />
      </AuthField>

      {message ? <AuthAlert variant="success">{message}</AuthAlert> : null}
      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

      <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
        {isSubmitting ? t("auth.verify.submitting") : t("auth.verify.submit")}
      </Button>

      <p className="form-hint auth-otp-resend">
        {t("auth.verify.resendPrompt")}{" "}
        <button
          type="button"
          className="auth-link-button"
          disabled={isSending || resendIn > 0 || !email.trim()}
          onClick={() => void sendOtp(email)}
        >
          {isSending
            ? t("auth.verify.resending")
            : resendIn > 0
              ? t("auth.verify.resendIn", { seconds: resendIn })
              : t("auth.verify.resend")}
        </button>
      </p>

      <p className="form-hint">
        {t("auth.verify.alreadyVerifiedPrefix")}{" "}
        <Link href="/login">{t("signIn")}</Link>
      </p>
    </form>
  );
}
