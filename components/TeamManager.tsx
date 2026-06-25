"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FiUsers } from "react-icons/fi";
import { getRoleLabel, getRoleSummary } from "../lib/i18n";
import { WORKFORCE_ROLES, type WorkforceRole } from "../lib/team";
import { canAccess } from "../lib/permissions";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { InviteTeamMember } from "./InviteTeamMember";
import { useLanguage } from "./LanguageSelector";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: WorkforceRole;
  roleLabel: string;
  status: string;
  isCurrentUser: boolean;
};

type TeamInvitation = {
  id: string;
  email: string;
  role: WorkforceRole;
  roleLabel: string;
  expiresAt: string;
  status: string;
};

type TeamPayload = {
  organization: { id: string; name: string; maxUsers: number; plan: string };
  members: TeamMember[];
  invitations: TeamInvitation[];
};

export function TeamManager() {
  const { t, locale } = useLanguage();
  const { user } = useAuth();
  const canManage = canAccess(user?.role, "canManageUsers");
  const [team, setTeam] = useState<TeamPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const roleOptions = useMemo(
    () =>
      WORKFORCE_ROLES.map((role) => ({
        value: role,
        label: getRoleLabel(locale, role),
      })),
    [locale],
  );

  const loadTeam = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }

    setError("");
    try {
      const response = await fetch("/api/team");
      const data = (await response.json()) as TeamPayload & { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("team.errors.loadFailed"));
      }

      setTeam(data);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.errors.loadFailed"));
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }, [canManage, t]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  async function handleRoleChange(memberId: string, role: WorkforceRole) {
    setMessage("");
    setError("");
    setUpdatingId(memberId);

    try {
      const response = await fetch(`/api/team/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("team.errors.updateRole"));
      }

      setMessage(data.message ?? t("team.messages.roleUpdated"));
      await loadTeam();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.errors.updateRole"));
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleRemoveMember(member: TeamMember) {
    if (!window.confirm(t("team.confirmRemove", { name: member.name }))) {
      return;
    }

    setMessage("");
    setError("");
    setDeletingId(member.id);

    try {
      const response = await fetch(`/api/team/members/${member.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("team.errors.removeMember"));
      }

      setMessage(data.message ?? t("team.messages.memberRemoved"));
      await loadTeam();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.errors.removeMember"));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCancelInvite(invitationId: string) {
    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/team/invitations/${invitationId}`, { method: "DELETE" });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("team.errors.cancelInvite"));
      }

      setMessage(data.message ?? t("team.messages.inviteCancelled"));
      await loadTeam();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.errors.cancelInvite"));
    }
  }

  if (!canManage) {
    return (
      <section className="section">
        <div className="empty-state">{t("team.adminOnly")}</div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="section">
        <div className="empty-state">{t("team.loading")}</div>
      </section>
    );
  }

  const memberCount = team?.members.length ?? 0;
  const inviteCount = team?.invitations.length ?? 0;
  const maxUsers = team?.organization.maxUsers ?? 1;

  return (
    <>
      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}

      <section className="section">
        <div className="section-header">
          <div>
            <h2>
              <FiUsers aria-hidden="true" /> {t("team.rolesTitle")}
            </h2>
            <p>
              {t("team.seatsUsed", {
                org: team?.organization.name ?? t("team.workspace"),
                used: memberCount + inviteCount,
                max: maxUsers,
              })}
            </p>
          </div>
        </div>

        <div className="role-cards">
          {WORKFORCE_ROLES.map((role) => (
            <article className="role-card" key={role}>
              <strong>{getRoleLabel(locale, role)}</strong>
              <p>{getRoleSummary(locale, role)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="invite">
        <InviteTeamMember
          seatsUsed={memberCount + inviteCount}
          maxUsers={maxUsers}
          onInvited={loadTeam}
        />
      </section>

      <section className="section">
        <h2>{t("team.membersTitle")}</h2>
        {team?.members.length ? (
          <DataList
            rows={team.members}
            rowKey={(member) => member.id}
            columns={[
              { key: "name", label: t("team.table.name") },
              { key: "email", label: t("team.table.email"), hideOnMobile: true },
              {
                key: "role",
                label: t("team.table.role"),
                render: (member) => (
                  <select
                    className="role-select"
                    value={member.role}
                    disabled={updatingId === member.id}
                    onChange={(event) => handleRoleChange(member.id, event.target.value as WorkforceRole)}
                    aria-label={t("team.roleForAria", { name: member.name })}
                  >
                    {roleOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                key: "status",
                label: t("team.table.status"),
                render: (member) => (
                  <span className="status-pill healthy">
                    {member.isCurrentUser ? t("team.table.you") : member.status}
                  </span>
                ),
              },
              {
                key: "actions",
                label: t("team.table.actions"),
                hideOnMobile: true,
                render: (member) =>
                  member.isCurrentUser ? (
                    <span className="form-hint">—</span>
                  ) : (
                    <Button
                      variant="table"
                      type="button"
                      disabled={deletingId === member.id || updatingId === member.id}
                      onClick={() => handleRemoveMember(member)}
                    >
                      {deletingId === member.id ? t("common.removing") : t("common.remove")}
                    </Button>
                  ),
              },
            ]}
          />
        ) : (
          <div className="empty-state">{t("team.emptyMembers")}</div>
        )}
      </section>

      {team?.invitations.length ? (
        <section className="section">
          <h2>{t("team.invitationsTitle")}</h2>
          <div className="card-list">
            {team.invitations.map((invite) => (
              <article className="card" key={invite.id}>
                <strong>{invite.email}</strong>
                <p>
                  {t("team.invitation.expires", {
                    role: invite.roleLabel,
                    date: new Date(invite.expiresAt).toLocaleDateString(),
                  })}
                </p>
                <Button type="button" onClick={() => handleCancelInvite(invite.id)}>
                  {t("team.invitation.cancel")}
                </Button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
