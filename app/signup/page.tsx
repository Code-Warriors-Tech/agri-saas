"use client";

import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "../../components/AuthLayout";
import { SignupForm } from "../../components/SignupForm";
import { useLanguage } from "../../components/LanguageSelector";
import { hasGoogleOAuth } from "../../lib/oauth-config";

function SignupPageContent() {
  const { t } = useLanguage();

  return (
    <AuthLayout
      title={t("auth.signup.title")}
      subtitle={t("auth.signup.subtitle")}
      wide
      footer={
        <p className="auth-switch">
          {t("auth.signup.footerPrefix")}{" "}
          <Link href="/login">{t("auth.signup.footerLink")}</Link>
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
        <SignupForm showGoogleOAuth={hasGoogleOAuth} />
      </Suspense>
    </AuthLayout>
  );
}

export default function SignupPage() {
  return <SignupPageContent />;
}
