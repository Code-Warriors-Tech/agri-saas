"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

type OrganizationDetail = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  maxUsers: number;
  maxFarms: number;
  createdAt: string;
  _count: { users: number; farms: number; crops: number };
  users: Array<{
    id: string;
    name: string | null;
    email: string;
    role: string;
    emailVerified: string | null;
    createdAt: string;
  }>;
  farms: Array<{
    id: string;
    name: string;
    region: string;
    createdAt: string;
  }>;
  subscriptions: Array<{
    id: string;
    plan: string;
    status: string;
    amount: number | null;
    currency: string;
    user: { id: string; name: string; email: string };
  }>;
};

const PLAN_OPTIONS = ["free", "pro", "enterprise"] as const;

export function AdminOrganizationDetail({ organizationId }: { organizationId: string }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [organization, setOrganization] = useState<OrganizationDetail | null>(null);
  const [draft, setDraft] = useState({ plan: "free", status: "active" });

  const loadOrganization = useCallback(async () => {
    setError("");
    const response = await fetch(`/api/admin/organizations/${organizationId}`);
    const data = (await response.json()) as {
      organization?: OrganizationDetail;
      error?: string;
    };
    if (!response.ok) {
      throw new Error(data.error ?? t("admin.errors.loadFailed"));
    }
    const org = data.organization ?? null;
    setOrganization(org);
    if (org) {
      setDraft({ plan: org.plan, status: org.status });
    }
  }, [organizationId, t]);

  useEffect(() => {
    loadOrganization()
      .catch((caughtError) => {
        setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.loadFailed"));
      })
      .finally(() => setLoading(false));
  }, [loadOrganization, t]);

  async function saveOrganization() {
    setMessage("");
    setError("");
    try {
      const response = await fetch(`/api/admin/organizations/${organizationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.updateFailed"));
      }
      setMessage(data.message ?? t("admin.save"));
      await loadOrganization();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.updateFailed"));
    }
  }

  if (loading) {
    return <p className="form-hint">{t("admin.loading")}</p>;
  }

  if (!organization) {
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
          <h2>{organization.name}</h2>
          <dl className="admin-detail-list">
            <div>
              <dt>{t("admin.table.slug")}</dt>
              <dd>{organization.slug}</dd>
            </div>
            <div>
              <dt>{t("admin.table.members")}</dt>
              <dd>{organization._count.users}</dd>
            </div>
            <div>
              <dt>{t("admin.table.farms")}</dt>
              <dd>{organization._count.farms}</dd>
            </div>
            <div>
              <dt>{t("admin.table.crops")}</dt>
              <dd>{organization._count.crops}</dd>
            </div>
            <div>
              <dt>{t("admin.table.joined")}</dt>
              <dd>{new Date(organization.createdAt).toLocaleString()}</dd>
            </div>
          </dl>

          <div className="admin-detail-form">
            <label>
              {t("admin.table.plan")}
              <select
                className="role-select"
                value={draft.plan}
                onChange={(event) => setDraft((current) => ({ ...current, plan: event.target.value }))}
              >
                {PLAN_OPTIONS.map((plan) => (
                  <option key={plan} value={plan}>
                    {plan}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("admin.table.status")}
              <select
                className="role-select"
                value={draft.status}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, status: event.target.value }))
                }
              >
                <option value="active">active</option>
                <option value="suspended">suspended</option>
                <option value="cancelled">cancelled</option>
              </select>
            </label>
            <Button type="button" onClick={() => void saveOrganization()}>
              {t("admin.save")}
            </Button>
          </div>
        </article>

        <article className="admin-detail-card">
          <h3>{t("admin.usersTitle")}</h3>
          {organization.users.length === 0 ? (
            <p className="form-hint">{t("admin.emptyUsers")}</p>
          ) : (
            <ul className="admin-feed">
              {organization.users.map((user) => (
                <li key={user.id}>
                  <strong>
                    <Link href={`/admin/users/${user.id}`}>{user.name ?? user.email}</Link>
                  </strong>
                  <span>
                    {user.role}
                    {!user.emailVerified ? ` · ${t("admin.unverified")}` : ""}
                  </span>
                  <small>{user.email}</small>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="admin-detail-card">
          <h3>{t("admin.stats.farms")}</h3>
          {organization.farms.length === 0 ? (
            <p className="form-hint">{t("admin.emptyFarms")}</p>
          ) : (
            <ul className="admin-feed">
              {organization.farms.map((farm) => (
                <li key={farm.id}>
                  <strong>{farm.name}</strong>
                  <span>{farm.region}</span>
                  <small>{new Date(farm.createdAt).toLocaleDateString()}</small>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="admin-detail-card">
          <h3>{t("admin.subscriptionsTitle")}</h3>
          {organization.subscriptions.length === 0 ? (
            <p className="form-hint">{t("admin.emptySubscriptions")}</p>
          ) : (
            <ul className="admin-feed">
              {organization.subscriptions.map((subscription) => (
                <li key={subscription.id}>
                  <strong>
                    {subscription.plan} · {subscription.status}
                  </strong>
                  <span>{subscription.user.email}</span>
                  <small>
                    {subscription.amount != null
                      ? `${subscription.currency} ${subscription.amount}`
                      : "—"}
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
