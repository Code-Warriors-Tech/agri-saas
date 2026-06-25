"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import { readApiResponse, toUserFetchError } from "../../lib/api-response";
import { AuthLayout } from "../../components/AuthLayout";
import { Button } from "../../components/Button";
import { useLanguage } from "../../components/LanguageSelector";
import { VerifyEmailOtpForm } from "../../components/VerifyEmailOtpForm";

function LegacyLinkVerification({ token }: { token: string }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState(t("auth.verify.legacyLoading"));

  useEffect(() => {
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await readApiResponse<{ message?: string; error?: string }>(
          res,
          t("auth.verify.legacyFailed"),
        );
        setStatus("success");
        setMessage(data.message ?? t("auth.verify.legacySuccess"));
      })
      .catch((error: unknown) => {
        setStatus("error");
        setMessage(toUserFetchError(error, t("auth.verify.legacyFailedRetry")));
      });
  }, [token, t]);

  return (
    <>
      <div className={`auth-verify-state auth-verify-${status}`} role="status">
        {status === "loading" ? <span className="auth-spinner" aria-hidden="true" /> : null}
        {status === "success" ? <FiCheckCircle aria-hidden="true" /> : null}
        {status === "error" ? <FiAlertCircle aria-hidden="true" /> : null}
        <p>{message}</p>
      </div>

      {status !== "loading" ? (
        <Button className="auth-submit" variant="primary" href="/login" fullWidth>
          {t("auth.verify.continueToSignIn")}
        </Button>
      ) : null}
    </>
  );
}

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email");

  if (token && !email) {
    return <LegacyLinkVerification token={token} />;
  }

  return <VerifyEmailOtpForm initialEmail={email ?? ""} />;
}

export default function VerifyEmailClient() {
  const { t } = useLanguage();

  return (
    <AuthLayout
      title={t("auth.verify.title")}
      subtitle={t("auth.verify.subtitle")}
      footer={
        <p className="auth-switch">
          {t("auth.verify.footerPrefix")}{" "}
          <Link href="/signup">{t("auth.verify.footerLink")}</Link>
        </p>
      }
    >
      <Suspense
        fallback={
          <div className="auth-status" role="status">
            <span className="auth-spinner" aria-hidden="true" />
            {t("common.loading")}
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </AuthLayout>
  );
}
