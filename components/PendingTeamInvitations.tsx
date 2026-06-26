"use client";

import { useCallback, useEffect, useState } from "react";
import { canAccess } from "../lib/permissions";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

export type PendingInvitation = {
  id: string;
  email: string;
  roleLabel: string;
  expiresAt: string;
};

type PendingTeamInvitationsProps = {
  invitations?: PendingInvitation[];
  refreshKey?: number;
  onChanged?: () => void;
  showTitle?: boolean;
};

export function PendingTeamInvitations({
  invitations: externalInvitations,
  refreshKey = 0,
  onChanged,
  showTitle = true,
}: PendingTeamInvitationsProps) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const canManage = canAccess(user?.role, "canManageUsers");
  const [invitations, setInvitations] = useState<PendingInvitation[]>(externalInvitations ?? []);
  const [loading, setLoading] = useState(externalInvitations === undefined);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadInvitations = useCallback(async () => {
    if (!canManage || externalInvitations !== undefined) {
      return;
    }

    setError("");
    try {
      const response = await fetch("/api/team");
      const data = (await response.json()) as {
        invitations?: PendingInvitation[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? t("team.errors.loadFailed"));
      }

      setInvitations(data.invitations ?? []);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.errors.loadFailed"));
      setInvitations([]);
    } finally {
      setLoading(false);
    }
  }, [canManage, externalInvitations, t]);

  useEffect(() => {
    if (externalInvitations !== undefined) {
      setInvitations(externalInvitations);
      setLoading(false);
      return;
    }

    void loadInvitations();
  }, [externalInvitations, loadInvitations, refreshKey]);

  async function handleRevoke(invitation: PendingInvitation) {
    if (!window.confirm(t("team.invitation.revokeConfirm", { email: invitation.email }))) {
      return;
    }

    setMessage("");
    setError("");
    setRevokingId(invitation.id);

    try {
      const response = await fetch(`/api/team/invitations/${invitation.id}`, { method: "DELETE" });
      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("team.errors.revokeInvite"));
      }

      setMessage(data.message ?? t("team.messages.inviteRevoked", { email: invitation.email }));
      if (externalInvitations === undefined) {
        setInvitations((current) => current.filter((item) => item.id !== invitation.id));
      }
      onChanged?.();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("team.errors.revokeInvite"));
    } finally {
      setRevokingId(null);
    }
  }

  if (!canManage) {
    return null;
  }

  if (loading) {
    return <p className="form-hint">{t("team.invitationsLoading")}</p>;
  }

  if (invitations.length === 0) {
    return null;
  }

  return (
    <div className="pending-invitations">
      {showTitle ? <h2>{t("team.invitationsTitle")}</h2> : null}
      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}
      <div className="card-list">
        {invitations.map((invite) => (
          <article className="card" key={invite.id}>
            <strong>{invite.email}</strong>
            <p>
              {t("team.invitation.expires", {
                role: invite.roleLabel,
                date: new Date(invite.expiresAt).toLocaleDateString(),
              })}
            </p>
            <Button
              type="button"
              variant="table"
              disabled={revokingId === invite.id}
              onClick={() => void handleRevoke(invite)}
            >
              {revokingId === invite.id ? t("team.invitation.revoking") : t("team.invitation.revoke")}
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
