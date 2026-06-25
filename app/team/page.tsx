"use client";

import { PageHeader } from "../../components/PageHeader";
import { TeamManager } from "../../components/TeamManager";
import { useLanguage } from "../../components/LanguageSelector";

export default function TeamPage() {
  const { t } = useLanguage();

  return (
    <div className="page">
      <PageHeader title={t("team.title")} description={t("team.description")} />

      <TeamManager />
    </div>
  );
}
