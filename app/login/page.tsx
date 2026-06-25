"use client";

import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "../../components/AuthLayout";
import { LoginForm } from "../../components/LoginForm";
import { useLanguage } from "../../components/LanguageSelector";
import { hasGoogleOAuth } from "../../lib/oauth-config";

function LoginPageContent() {
  const { t } = useLanguage();

  return (
    <AuthLayout
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={
        <p className="auth-switch">
          {t("auth.login.footerPrefix")}{" "}
          <Link href="/signup">{t("auth.login.footerLink")}</Link>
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
        <LoginForm showGoogleOAuth={hasGoogleOAuth} />
      </Suspense>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return <LoginPageContent />;
}
