"use client";

import { useMemo, useState, type FormEvent } from "react";
import { FiCopy, FiMail, FiUserPlus } from "react-icons/fi";
import { getRoleLabel } from "../lib/i18n";
import { DEFAULT_WORKFORCE_ROLE, WORKFORCE_ROLES, type WorkforceRole } from "../lib/team";
import { canAccess } from "../lib/permissions";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

type InviteTeamMemberProps = {
  seatsUsed?: number;
  maxUsers?: number;
  onInvited?: () => void;
  compact?: boolean;
};

export function InviteTeamMember({ seatsUsed = 0, maxUsers = 10, onInvited, compact = false }: InviteTeamMemberProps) {
  const { t, locale } = useLanguage();
  const { user } = useAuth();
  const canManage = canAccess(user?.role, "canManageUsers");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkforceRole>(DEFAULT_WORKFORCE_ROLE);
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");

  const roleOptions = useMemo(
    () =>
      WORKFORCE_ROLES.map((role) => ({
        value: role,
        label: getRoleLabel(locale, role),
      })),
    [locale],
  );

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
        throw new Error(data.error ?? t("team.invite.sendFailed"));
      }

      setMessage(data.message ?? t("team.invite.created"));
      setInviteUrl(data.invitation?.inviteUrl ?? "");
      setInviteEmail("");
      setInviteRole(DEFAULT_WORKFORCE_ROLE);
      onInvited?.();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.invite.sendFailed"));
    } finally {
      setIsInviting(false);
    }
  }

  async function copyInviteLink() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setMessage(t("team.invite.copySuccess"));
    } catch {
      setMessage(t("team.invite.copyManual"));
    }
  }

  return (
    <div className={compact ? "invite-team-compact" : "invite-team-panel"}>
      {!compact ? (
        <div className="section-header">
          <div>
            <h2>{t("team.invite.title")}</h2>
            <p>{t("team.invite.descriptionEmail", { used: seatsUsed, max: maxUsers })}</p>
          </div>
        </div>
      ) : null}

      <form className="team-invite-form" onSubmit={handleInvite}>
        <label>
          {t("team.invite.email")}
          <span className="auth-input">
            <FiMail aria-hidden="true" />
            <input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder={t("team.invite.emailPlaceholder")}
              required
              disabled={atCapacity}
            />
          </span>
        </label>
        <label>
          {t("team.invite.role")}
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
          {isInviting ? t("team.invite.submitting") : t("team.invite.submit")}
        </Button>
      </form>

      {atCapacity ? <p className="form-hint">{t("team.invite.atCapacity")}</p> : null}

      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}

      {inviteUrl ? (
        <div className="invite-link-box">
          <label>
            {t("team.invite.shareLink")}
            <input type="text" readOnly value={inviteUrl} className="invite-link-input" />
          </label>
          <Button type="button" variant="secondary" onClick={copyInviteLink}>
            <FiCopy aria-hidden="true" /> {t("team.invite.copyLink")}
          </Button>
          <p className="form-hint">{t("team.invite.linkHintFull")}</p>
        </div>
      ) : null}
    </div>
  );
}
