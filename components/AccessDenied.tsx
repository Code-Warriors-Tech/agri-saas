"use client";

import Link from "next/link";
import { getRoleLabel } from "../lib/i18n";
import { useLanguage } from "./LanguageSelector";

type AccessDeniedProps = {
  role?: string | null;  
  message?: string;
};

export function AccessDenied({ role, message }: AccessDeniedProps) {
  const { t, locale } = useLanguage();
  const roleLabel = getRoleLabel(locale, role);

  return (
    <section className="section access-denied">
      <h2>{t("access.title")}</h2>
      <p>{message ?? t("access.defaultMessage")}</p>
      {role ? (
        <p className="access-denied-role">{t("access.roleHint", { role: roleLabel })}</p>
      ) : null}
      <Link className="quick-action-btn" href="/dashboard">
        {t("access.backToDashboard")}
      </Link>
    </section>
  );
}
