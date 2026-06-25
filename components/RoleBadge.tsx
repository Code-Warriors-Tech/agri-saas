"use client";

import { getRoleLabel } from "../lib/i18n";
import { useAuth } from "./AuthProvider";
import { useLanguage } from "./LanguageSelector";

export function RoleBadge() {
  const { user } = useAuth();
  const { locale } = useLanguage();
  const label = getRoleLabel(locale, user?.role ?? "FARM_MANAGER");

  return <span className={`role-badge${user?.role === "SUPER_ADMIN" ? " role-badge-super-admin" : ""}`}>{label}</span>;
}
