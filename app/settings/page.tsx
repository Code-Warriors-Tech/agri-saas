"use client";

import { InviteTeamMember } from "../../components/InviteTeamMember";
import { NotificationSettings } from "../../components/NotificationSettings";
import { PageHeader } from "../../components/PageHeader";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { RoleGate } from "../../components/RoleGate";
import { SubscriptionManager } from "../../components/SubscriptionManager";
import { usePermissions } from "../../hooks/usePermissions";

export default function SettingsPage() {
  const { roleLabel } = usePermissions();

  return (
    <div className="page">
      <PageHeader
        title="Account settings"
        description={`Manage preferences for your ${roleLabel} workspace.`}
      />

      <ReadOnlyBanner />

      <RoleGate permission="canManageUsers">
        <section className="section">
          <InviteTeamMember compact />
        </section>
      </RoleGate>

      <RoleGate
        permission="canManageSubscription"
        fallback={
          <section className="section">
            <h2>Subscription</h2>
            <p className="empty-state">Subscription management is limited to administrators.</p>
          </section>
        }
      >
        <section className="section">
          <h2>Subscription</h2>
          <SubscriptionManager />
        </section>
      </RoleGate>

      <section className="section">
        <h2>Notifications</h2>
        <NotificationSettings />
      </section>
    </div>
  );
}
