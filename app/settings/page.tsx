"use client";

import { useState } from "react";
import { ChangePasswordForm } from "../../components/ChangePasswordForm";
import { InviteTeamMember } from "../../components/InviteTeamMember";
import { PendingTeamInvitations } from "../../components/PendingTeamInvitations";
import { NotificationSettings } from "../../components/NotificationSettings";
import { PageHeader } from "../../components/PageHeader";
import { RoleGate } from "../../components/RoleGate";
import { SubscriptionManager } from "../../components/SubscriptionManager";
import { SuperAdminSettings } from "../../components/SuperAdminSettings";
import { useLanguage } from "../../components/LanguageSelector";
import { usePermissions } from "../../hooks/usePermissions";
import { getRoleLabel } from "../../lib/i18n";
import { isSuperAdmin } from "../../lib/super-admin";

export default function SettingsPage() {
  const { role, isReadOnly } = usePermissions();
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
        description={
          isReadOnly
            ? t("settings.descriptionViewer")
            : t("settings.description", { role: roleLabel })
        }
      />

      <RoleGate permission="canManageUsers">
        <section className="section">
          <InviteTeamMember compact onInvited={() => setInviteRefreshKey((key) => key + 1)} />
          <PendingTeamInvitations refreshKey={inviteRefreshKey} showTitle={false} />
        </section>
      </RoleGate>

      <RoleGate permission="canManageSubscription">
        <section className="section">
          <h2>{t("settings.subscriptionTitle")}</h2>
          <SubscriptionManager />
        </section>
      </RoleGate>

      <RoleGate permission="canChangePassword">
        <section className="section">
          <h2>{t("settings.passwordTitle")}</h2>
          <ChangePasswordForm />
        </section>
      </RoleGate>

      <RoleGate permission="canManageNotificationPreferences">
        <section className="section">
          <h2>{t("settings.notificationsTitle")}</h2>
          <NotificationSettings />
        </section>
      </RoleGate>
    </div>
  );
}
