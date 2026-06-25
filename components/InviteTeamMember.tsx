"use client";

import { useState, type FormEvent } from "react";
import { FiCopy, FiMail, FiUserPlus } from "react-icons/fi";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { DEFAULT_WORKFORCE_ROLE, WORKFORCE_ROLES, type WorkforceRole } from "../lib/team";
import { formatRole, canAccess } from "../lib/permissions";

const roleOptions = WORKFORCE_ROLES.map((role) => ({
  value: role,
  label: formatRole(role),
}));

type InviteTeamMemberProps = {
  seatsUsed?: number;
  maxUsers?: number;
  onInvited?: () => void;
  compact?: boolean;
};

export function InviteTeamMember({ seatsUsed = 0, maxUsers = 10, onInvited, compact = false }: InviteTeamMemberProps) {
  const { user } = useAuth();
  const canManage = canAccess(user?.role, "canManageUsers");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkforceRole>(DEFAULT_WORKFORCE_ROLE);
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");

  const atCapacity = seatsUsed >= maxUsers;

  if (!canManage) {
    return null;
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setInviteUrl("");
    setIsInviting(true);

    try {
      const response = await fetch("/api/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        invitation?: { inviteUrl?: string };
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to send invitation.");
      }

      setMessage(data.message ?? "Invitation created.");
      setInviteUrl(data.invitation?.inviteUrl ?? "");
      setInviteEmail("");
      setInviteRole(DEFAULT_WORKFORCE_ROLE);
      onInvited?.();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to send invitation.");
    } finally {
      setIsInviting(false);
    }
  }

  async function copyInviteLink() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setMessage("Invite link copied to clipboard.");
    } catch {
      setMessage("Copy the link manually from the field below.");
    }
  }

  return (
    <div className={compact ? "invite-team-compact" : "invite-team-panel"}>
      {!compact ? (
        <div className="section-header">
          <div>
            <h2>Invite team member</h2>
            <p>
              Administrators can invite people by email. An invitation email is sent automatically (
              {seatsUsed} of {maxUsers} seats used).
            </p>
          </div>
        </div>
      ) : null}

      <form className="team-invite-form" onSubmit={handleInvite}>
        <label>
          Email address
          <span className="auth-input">
            <FiMail aria-hidden="true" />
            <input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder="teammate@farm.com"
              required
              disabled={atCapacity}
            />
          </span>
        </label>
        <label>
          Role
          <select
            value={inviteRole}
            onChange={(event) => setInviteRole(event.target.value as WorkforceRole)}
            disabled={atCapacity}
          >
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <Button variant="primary" type="submit" disabled={isInviting || atCapacity}>
          <FiUserPlus aria-hidden="true" />
          {isInviting ? "Sending invite..." : "Send invitation"}
        </Button>
      </form>

      {atCapacity ? (
        <p className="form-hint">User limit reached. Upgrade your plan to invite more members.</p>
      ) : null}

      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}

      {inviteUrl ? (
        <div className="invite-link-box">
          <label>
            Share this invite link
            <input type="text" readOnly value={inviteUrl} className="invite-link-input" />
          </label>
          <Button type="button" variant="secondary" onClick={copyInviteLink}>
            <FiCopy aria-hidden="true" /> Copy link
          </Button>
          <p className="form-hint">The invitee must sign up with the same email address using this link (valid 7 days).</p>
        </div>
      ) : null}
    </div>
  );
}
