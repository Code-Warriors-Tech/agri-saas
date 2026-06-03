"use client";

import { UserRole } from "@prisma/client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FiMail, FiUserPlus, FiUsers } from "react-icons/fi";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { ROLE_DESCRIPTIONS, WORKFORCE_ROLES } from "../lib/team";
import { formatRole, canAccess } from "../lib/permissions";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  status: string;
  isCurrentUser: boolean;
};

type TeamInvitation = {
  id: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  expiresAt: string;
  status: string;
};

type TeamPayload = {
  organization: { id: string; name: string; maxUsers: number; plan: string };
  members: TeamMember[];
  invitations: TeamInvitation[];
};

const roleOptions = WORKFORCE_ROLES.map((role) => ({
  value: role,
  label: formatRole(role),
}));

export function TeamManager() {
  const { user } = useAuth();
  const canManage = canAccess(user?.role, "canManageUsers");
  const [team, setTeam] = useState<TeamPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>(UserRole.STAFF);
  const [isInviting, setIsInviting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
        throw new Error(data.error ?? "Unable to load team.");
      }

      setTeam(data);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load team.");
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsInviting(true);

    try {
      const response = await fetch("/api/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to send invitation.");
      }

      setMessage(data.message ?? "Invitation sent.");
      setInviteEmail("");
      setInviteRole(UserRole.STAFF);
      await loadTeam();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to send invitation.");
    } finally {
      setIsInviting(false);
    }
  }

  async function handleRoleChange(memberId: string, role: UserRole) {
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
        throw new Error(data.error ?? "Unable to update role.");
      }

      setMessage(data.message ?? "Role updated.");
      await loadTeam();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update role.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleCancelInvite(invitationId: string) {
    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/team/invitations/${invitationId}`, { method: "DELETE" });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to cancel invitation.");
      }

      setMessage(data.message ?? "Invitation cancelled.");
      await loadTeam();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to cancel invitation.");
    }
  }

  if (!canManage) {
    return (
      <section className="section">
        <div className="empty-state">
          Team management is available to workspace administrators only. Contact your admin to request a role change.
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="section">
        <div className="empty-state">Loading team...</div>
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
              <FiUsers aria-hidden="true" /> Workforce roles
            </h2>
            <p>
              {team?.organization.name ?? "Workspace"} — {memberCount + inviteCount} of {maxUsers} seats used
            </p>
          </div>
        </div>

        <div className="role-cards">
          {WORKFORCE_ROLES.map((role) => (
            <article className="role-card" key={role}>
              <strong>{formatRole(role)}</strong>
              <p>{ROLE_DESCRIPTIONS[role]}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2>Invite team member</h2>
            <p>Send an email invitation with Admin, Farm Manager, Staff, or Viewer access.</p>
          </div>
        </div>

        <form className="team-invite-form" onSubmit={handleInvite}>
          <label>
            Email address
            <span className="auth-input">
              <FiMail aria-hidden="true" />
              <input
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="ibrahim@greenplateau.ng"
                required
              />
            </span>
          </label>
          <label>
            Role
            <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as UserRole)}>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <Button variant="primary" type="submit" disabled={isInviting || memberCount + inviteCount >= maxUsers}>
            <FiUserPlus aria-hidden="true" />
            {isInviting ? "Sending..." : "Send invitation"}
          </Button>
        </form>
      </section>

      <section className="section">
        <h2>Active members</h2>
        {team?.members.length ? (
          <DataList
            rows={team.members}
            rowKey={(member) => member.id}
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Email", hideOnMobile: true },
              {
                key: "role",
                label: "Role",
                render: (member) => (
                  <select
                    className="role-select"
                    value={member.role}
                    disabled={updatingId === member.id}
                    onChange={(event) => handleRoleChange(member.id, event.target.value as UserRole)}
                    aria-label={`Role for ${member.name}`}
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
                label: "Status",
                render: (member) => (
                  <span className="status-pill healthy">
                    {member.isCurrentUser ? "You" : member.status}
                  </span>
                ),
              },
            ]}
          />
        ) : (
          <div className="empty-state">No team members found for this organization.</div>
        )}
      </section>

      {team?.invitations.length ? (
        <section className="section">
          <h2>Pending invitations</h2>
          <div className="card-list">
            {team.invitations.map((invite) => (
              <article className="card" key={invite.id}>
                <strong>{invite.email}</strong>
                <p>
                  {invite.roleLabel} — expires {new Date(invite.expiresAt).toLocaleDateString()}
                </p>
                <Button type="button" onClick={() => handleCancelInvite(invite.id)}>
                  Cancel invitation
                </Button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
