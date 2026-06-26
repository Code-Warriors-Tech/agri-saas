"use client";

import { useState } from "react";
import { InviteTeamMember } from "../../components/InviteTeamMember";
import { PendingTeamInvitations } from "../../components/PendingTeamInvitations";
import { NotificationSettings } from "../../components/NotificationSettings";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { RoleGate } from "../../components/RoleGate";
import { SubscriptionManager } from "../../components/SubscriptionManager";
import { SuperAdminSettings } from "../../components/SuperAdminSettings";
import { useLanguage } from "../../components/LanguageSelector";
import { usePermissions } from "../../hooks/usePermissions";
import { getRoleLabel } from "../../lib/i18n";
import { isSuperAdmin } from "../../lib/super-admin";

export default function SettingsPage() {
  const { role } = usePermissions();
  const { t, locale } = useLanguage();
  const roleLabel = getRoleLabel(locale, role);
  const [inviteRefreshKey, setInviteRefreshKey] = useState(0);

  if (isSuperAdmin(role)) {
    return (
      <div className="page">
        <PageHeader
          title={t("settings.superAdmin.title")}
          description={t("settings.superAdmin.description")}
          showRole={false}
        />
        <SuperAdminSettings />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={t("settings.title")}
        description={t("settings.description", { role: roleLabel })}
      />

      <ReadOnlyBanner />

      <RoleGate permission="canManageUsers">
        <section className="section">
          <InviteTeamMember compact onInvited={() => setInviteRefreshKey((key) => key + 1)} />
          <PendingTeamInvitations refreshKey={inviteRefreshKey} showTitle={false} />
        </section>
      </RoleGate>

      <RoleGate
        permission="canManageSubscription"
        fallback={
          <section className="section">
            <h2>{t("settings.subscriptionTitle")}</h2>
            <p className="empty-state">{t("settings.subscriptionAdminOnly")}</p>
          </section>
        }
      >
        <section className="section">
          <h2>{t("settings.subscriptionTitle")}</h2>
          <SubscriptionManager />
        </section>
      </RoleGate>

      <section className="section">
        <h2>{t("settings.notificationsTitle")}</h2>
        <NotificationSettings />
      </section>
    </div>
  );
}
