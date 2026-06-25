"use client";

import { useAuth } from "./AuthProvider";
import { useLanguage } from "./LanguageSelector";
import { isOrganizationActive } from "../lib/organization-access";
import { isSuperAdmin } from "../lib/super-admin";

export function SuspendedOrgBanner() {
  const { user } = useAuth();
  const { t } = useLanguage();

  if (!user?.organization || isSuperAdmin(user.role)) {
    return null;
  }

  if (isOrganizationActive(user.organization.status)) {
    return null;
  }

  return (
    <div className="org-suspended-banner" role="alert">
      <strong>{t("shell.orgSuspendedTitle")}</strong>
      <p>{t("shell.orgSuspendedMessage")}</p>
    </div>
  );
}
