"use client";

import { getRoleLabel } from "../lib/i18n";
import { usePermissions } from "../hooks/usePermissions";
import { useLanguage } from "./LanguageSelector";

export function ReadOnlyBanner() {
  const { isReadOnly, role } = usePermissions();
  const { t, locale } = useLanguage();

  if (!isReadOnly) {
    return null;
  }

  const roleLabel = getRoleLabel(locale, role);

  return (
    <div className="read-only-banner" role="status">
      <strong>{t("readOnly.title")}</strong>
      <span>{t("readOnly.message", { role: roleLabel })}</span>
    </div>
  );
}
