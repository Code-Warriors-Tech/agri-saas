"use client";

import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "../../components/AuthLayout";
import { ResetPasswordForm } from "../../components/ResetPasswordForm";
import { useLanguage } from "../../components/LanguageSelector";

function ResetPasswordPageContent() {
  const { t } = useLanguage();

  return (
    <AuthLayout
      title={t("auth.reset.title")}
      subtitle={t("auth.reset.subtitle")}
      footer={
        <p className="auth-switch">
          <Link href="/login">{t("auth.reset.footerLink")}</Link>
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
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return <ResetPasswordPageContent />;
}
