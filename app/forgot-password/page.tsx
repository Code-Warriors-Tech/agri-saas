"use client";

import Link from "next/link";
import { AuthLayout } from "../../components/AuthLayout";
import { ForgotPasswordForm } from "../../components/ForgotPasswordForm";
import { useLanguage } from "../../components/LanguageSelector";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();

  return (
    <AuthLayout
      title={t("auth.forgot.title")}
      subtitle={t("auth.forgot.subtitle")}
      footer={
        <p className="auth-switch">
          {t("auth.forgot.footerPrefix")}{" "}
          <Link href="/login">{t("auth.forgot.footerLink")}</Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
