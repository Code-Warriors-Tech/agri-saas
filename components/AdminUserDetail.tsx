"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

type UserDetail = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  roleLabel: string;
  organizationId: string | null;
  emailVerified: string | null;
  createdAt: string;
  updatedAt: string;
  organization: {
    id: string;
    name: string;
    plan: string;
    status: string;
    slug: string;
  } | null;
  subscriptions: Array<{
    id: string;
    plan: string;
    status: string;
    amount: number | null;
    currency: string;
    currentPeriodEnd: string | null;
  }>;
};

export function AdminUserDetail({ userId }: { userId: string }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<UserDetail | null>(null);

  const loadUser = useCallback(async () => {
    setError("");
    const response = await fetch(`/api/admin/users/${userId}`);
    const data = (await response.json()) as { user?: UserDetail; error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? t("admin.errors.loadFailed"));
    }
    setUser(data.user ?? null);
  }, [t, userId]);

  useEffect(() => {
    loadUser()
      .catch((caughtError) => {
        setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.loadFailed"));
      })
      .finally(() => setLoading(false));
  }, [loadUser, t]);

  async function verifyEmail() {
    setMessage("");
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/verify-email`, { method: "POST" });
      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.updateFailed"));
      }
      setMessage(data.message ?? t("admin.verifyEmailSuccess"));
      await loadUser();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.updateFailed"));
    }
  }

  if (loading) {
    return <p className="form-hint">{t("admin.loading")}</p>;
  }

  if (!user) {
    return <p className="form-error">{error || t("admin.errors.loadFailed")}</p>;
  }

  return (
    <div className="admin-detail">
      <Link href="/admin" className="admin-back-link">
        ← {t("admin.backToConsole")}
      </Link>

      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}

      <div className="admin-detail-grid">
        <article className="admin-detail-card">
          <h2>{user.name ?? user.email}</h2>
          <dl className="admin-detail-list">
            <div>
              <dt>{t("admin.table.email")}</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>{t("admin.table.role")}</dt>
              <dd>{user.roleLabel}</dd>
            </div>
            <div>
              <dt>{t("admin.table.organization")}</dt>
              <dd>
                {user.organization ? (
                  <Link href={`/admin/organizations/${user.organization.id}`}>
                    {user.organization.name}
                  </Link>
                ) : (
                  t("admin.noOrganization")
                )}
              </dd>
            </div>
            <div>
              <dt>{t("admin.table.verified")}</dt>
              <dd>
                {user.emailVerified ? (
                  new Date(user.emailVerified).toLocaleString()
                ) : (
                  <span className="admin-badge admin-badge-warning">{t("admin.unverified")}</span>
                )}
              </dd>
            </div>
            <div>
              <dt>{t("admin.table.joined")}</dt>
              <dd>{new Date(user.createdAt).toLocaleString()}</dd>
            </div>
          </dl>

          {!user.emailVerified ? (
            <Button type="button" onClick={() => void verifyEmail()}>
              {t("admin.verifyEmail")}
            </Button>
          ) : null}
        </article>

        <article className="admin-detail-card">
          <h3>{t("admin.subscriptionsTitle")}</h3>
          {user.subscriptions.length === 0 ? (
            <p className="form-hint">{t("admin.emptySubscriptions")}</p>
          ) : (
            <ul className="admin-feed">
              {user.subscriptions.map((subscription) => (
                <li key={subscription.id}>
                  <strong>
                    {subscription.plan} · {subscription.status}
                  </strong>
                  <span>
                    {subscription.amount != null
                      ? `${subscription.currency} ${subscription.amount}`
                      : "—"}
                  </span>
                  <small>
                    {subscription.currentPeriodEnd
                      ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
                      : t("admin.noPeriodEnd")}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </div>
  );
}
