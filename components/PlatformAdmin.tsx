"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

type AdminTab = "monitor" | "users" | "organizations" | "subscriptions";

type AdminUser = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  roleLabel: string;
  organizationId: string | null;
  emailVerified: string | null;
  organization: { id: string; name: string; plan: string; status?: string } | null;
};

type AdminOrganization = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  maxUsers: number;
  maxFarms: number;
  _count: { users: number; farms: number };
};

type AdminSubscription = {
  id: string;
  plan: string;
  status: string;
  amount: number | null;
  currency: string;
  paymentMethod: string | null;
  currentPeriodEnd: string | null;
  user: { id: string; name: string; email: string };
  organization: { id: string; name: string; plan: string } | null;
};

type PlatformActivity = {
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    organization: { name: string } | null;
  }>;
  recentOrganizations: Array<{
    id: string;
    name: string;
    plan: string;
    status: string;
    createdAt: string;
    _count: { users: number; farms: number };
  }>;
  recentTasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    createdAt: string;
    assignedTo: { name: string; email: string } | null;
  }>;
  recentActivities: Array<{
    id: string;
    title: string;
    type: string;
    status: string;
    createdAt: string;
    field: { name: string; farm: { name: string } | null } | null;
  }>;
};

const ROLE_OPTIONS = ["ADMIN", "FARM_MANAGER", "STAFF", "VIEWER"] as const;
const PLAN_OPTIONS = ["free", "pro", "enterprise"] as const;
const SUBSCRIPTION_STATUS_OPTIONS = ["active", "cancelled", "past_due"] as const;

export function PlatformAdmin() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<AdminTab>("monitor");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [orgSearch, setOrgSearch] = useState("");
  const [stats, setStats] = useState({
    organizationCount: 0,
    userCount: 0,
    farmCount: 0,
    activeSubscriptionCount: 0,
    pendingTaskCount: 0,
    suspendedOrganizationCount: 0,
    unverifiedUserCount: 0,
  });
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [activity, setActivity] = useState<PlatformActivity | null>(null);
  const [userDrafts, setUserDrafts] = useState<Record<string, { role: string; organizationId: string }>>({});
  const [orgDrafts, setOrgDrafts] = useState<Record<string, { plan: string; status: string }>>({});
  const [subscriptionDrafts, setSubscriptionDrafts] = useState<
    Record<string, { plan: string; status: string }>
  >({});

  const roleOptions = useMemo(
    () =>
      ROLE_OPTIONS.map((role) => ({
        value: role,
        label:
          role === "ADMIN"
            ? t("roles.admin")
            : role === "FARM_MANAGER"
              ? t("roles.farmManager")
              : role === "STAFF"
                ? t("roles.staff")
                : t("roles.viewer"),
      })),
    [t],
  );

  const tabs = useMemo(
    () =>
      [
        { id: "monitor" as const, label: t("admin.tabs.monitor") },
        { id: "users" as const, label: t("admin.tabs.users") },
        { id: "organizations" as const, label: t("admin.tabs.organizations") },
        { id: "subscriptions" as const, label: t("admin.tabs.subscriptions") },
      ] satisfies Array<{ id: AdminTab; label: string }>,
    [t],
  );

  const loadData = useCallback(async () => {
    setError("");
    const userQuery = userSearch.trim();
    const orgQuery = orgSearch.trim();

    const [overviewRes, usersRes, orgsRes, subscriptionsRes, activityRes] = await Promise.all([
      fetch("/api/admin/overview"),
      fetch(userQuery ? `/api/admin/users?q=${encodeURIComponent(userQuery)}` : "/api/admin/users"),
      fetch(orgQuery ? `/api/admin/organizations?q=${encodeURIComponent(orgQuery)}` : "/api/admin/organizations"),
      fetch("/api/admin/subscriptions"),
      fetch("/api/admin/activity"),
    ]);

    if (!overviewRes.ok || !usersRes.ok || !orgsRes.ok || !subscriptionsRes.ok || !activityRes.ok) {
      throw new Error(t("admin.errors.loadFailed"));
    }

    const overview = (await overviewRes.json()) as { stats: typeof stats };
    const usersData = (await usersRes.json()) as { users?: AdminUser[] };
    const orgsData = (await orgsRes.json()) as { organizations?: AdminOrganization[] };
    const subscriptionsData = (await subscriptionsRes.json()) as {
      subscriptions?: AdminSubscription[];
    };
    const activityData = (await activityRes.json()) as PlatformActivity;

    setStats(overview.stats);
    setUsers(usersData.users ?? []);
    setOrganizations(orgsData.organizations ?? []);
    setSubscriptions(subscriptionsData.subscriptions ?? []);
    setActivity(activityData);
    setUserDrafts(
      Object.fromEntries(
        (usersData.users ?? []).map((user) => [
          user.id,
          { role: user.role, organizationId: user.organizationId ?? "" },
        ]),
      ),
    );
    setOrgDrafts(
      Object.fromEntries(
        (orgsData.organizations ?? []).map((org) => [org.id, { plan: org.plan, status: org.status }]),
      ),
    );
    setSubscriptionDrafts(
      Object.fromEntries(
        (subscriptionsData.subscriptions ?? []).map((subscription) => [
          subscription.id,
          { plan: subscription.plan, status: subscription.status },
        ]),
      ),
    );
  }, [orgSearch, t, userSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData()
        .catch((caughtError) => {
          setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.loadFailed"));
        })
        .finally(() => setLoading(false));
    }, activeTab === "users" || activeTab === "organizations" ? 300 : 0);

    return () => window.clearTimeout(timer);
  }, [activeTab, loadData, t]);

  async function saveUser(userId: string) {
    const draft = userDrafts[userId];
    if (!draft) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: draft.role,
          organizationId: draft.organizationId || null,
        }),
      });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.updateFailed"));
      }

      setMessage(data.message ?? t("admin.save"));
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.updateFailed"));
    }
  }

  async function verifyUserEmail(userId: string) {
    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/users/${userId}/verify-email`, { method: "POST" });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.updateFailed"));
      }

      setMessage(data.message ?? t("admin.verifyEmailSuccess"));
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.updateFailed"));
    }
  }

  async function removeUser(userId: string, name: string) {
    if (!window.confirm(t("admin.confirmRemoveUser"))) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.deleteFailed"));
      }

      setMessage(data.message ?? `${name} removed.`);
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.deleteFailed"));
    }
  }

  async function saveOrganization(orgId: string) {
    const draft = orgDrafts[orgId];
    if (!draft) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/organizations/${orgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.updateFailed"));
      }

      setMessage(data.message ?? t("admin.save"));
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.updateFailed"));
    }
  }

  async function removeOrganization(orgId: string, name: string) {
    if (!window.confirm(t("admin.confirmRemoveOrg"))) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/organizations/${orgId}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.deleteFailed"));
      }

      setMessage(data.message ?? `${name} removed.`);
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.deleteFailed"));
    }
  }

  async function saveSubscription(subscriptionId: string) {
    const draft = subscriptionDrafts[subscriptionId];
    if (!draft) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/admin/subscriptions/${subscriptionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("admin.errors.updateFailed"));
      }

      setMessage(data.message ?? t("admin.save"));
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("admin.errors.updateFailed"));
    }
  }

  if (loading) {
    return <p className="form-hint">{t("admin.loading")}</p>;
  }

  return (
    <div className="platform-admin">
      <p className="form-hint admin-live-note">{t("admin.liveDataNote")}</p>

      <div className="admin-tabs" role="tablist" aria-label={t("admin.title")}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`admin-tab${activeTab === tab.id ? " admin-tab-active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}

      {activeTab === "monitor" ? (
        <>
          <div className="admin-stat-grid">
            <article className="admin-stat-card">
              <strong>{stats.organizationCount}</strong>
              <span>{t("admin.stats.organizations")}</span>
            </article>
            <article className="admin-stat-card">
              <strong>{stats.userCount}</strong>
              <span>{t("admin.stats.users")}</span>
            </article>
            <article className="admin-stat-card">
              <strong>{stats.farmCount}</strong>
              <span>{t("admin.stats.farms")}</span>
            </article>
            <article className="admin-stat-card">
              <strong>{stats.activeSubscriptionCount}</strong>
              <span>{t("admin.stats.subscriptions")}</span>
            </article>
            <article className="admin-stat-card">
              <strong>{stats.pendingTaskCount}</strong>
              <span>{t("admin.stats.pendingTasks")}</span>
            </article>
            <article className="admin-stat-card admin-stat-card-warning">
              <strong>{stats.suspendedOrganizationCount}</strong>
              <span>{t("admin.stats.suspendedOrgs")}</span>
            </article>
            <article className="admin-stat-card admin-stat-card-warning">
              <strong>{stats.unverifiedUserCount}</strong>
              <span>{t("admin.stats.unverifiedUsers")}</span>
            </article>
          </div>

          <section className="section">
            <h2>{t("admin.activityTitle")}</h2>
            <div className="admin-activity-grid">
              <article className="admin-activity-card">
                <h3>{t("admin.recentSignups")}</h3>
                {activity?.recentUsers.length ? (
                  <ul className="admin-feed">
                    {activity.recentUsers.map((user) => (
                      <li key={user.id}>
                        <strong>
                          <Link href={`/admin/users/${user.id}`}>{user.name}</Link>
                        </strong>
                        <span>{user.email}</span>
                        <small>
                          {user.organization?.name ?? t("admin.noOrganization")} ·{" "}
                          {new Date(user.createdAt).toLocaleString()}
                        </small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="form-hint">{t("admin.emptyActivity")}</p>
                )}
              </article>

              <article className="admin-activity-card">
                <h3>{t("admin.recentOrganizations")}</h3>
                {activity?.recentOrganizations.length ? (
                  <ul className="admin-feed">
                    {activity.recentOrganizations.map((org) => (
                      <li key={org.id}>
                        <strong>
                          <Link href={`/admin/organizations/${org.id}`}>{org.name}</Link>
                        </strong>
                        <span>
                          {org.plan} · {org.status}
                        </span>
                        <small>
                          {org._count.users} users · {org._count.farms} farms ·{" "}
                          {new Date(org.createdAt).toLocaleString()}
                        </small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="form-hint">{t("admin.emptyOrganizations")}</p>
                )}
              </article>

              <article className="admin-activity-card">
                <h3>{t("admin.recentTasks")}</h3>
                {activity?.recentTasks.length ? (
                  <ul className="admin-feed">
                    {activity.recentTasks.map((task) => (
                      <li key={task.id}>
                        <strong>{task.title}</strong>
                        <span>
                          {task.status} · {task.priority}
                        </span>
                        <small>
                          {task.assignedTo?.name ?? "—"} · {new Date(task.createdAt).toLocaleString()}
                        </small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="form-hint">{t("admin.emptyActivity")}</p>
                )}
              </article>

              <article className="admin-activity-card">
                <h3>{t("admin.recentActivities")}</h3>
                {activity?.recentActivities.length ? (
                  <ul className="admin-feed">
                    {activity.recentActivities.map((item) => (
                      <li key={item.id}>
                        <strong>{item.title}</strong>
                        <span>
                          {item.type} · {item.status}
                        </span>
                        <small>
                          {item.field?.farm?.name ?? "—"} / {item.field?.name ?? "—"} ·{" "}
                          {new Date(item.createdAt).toLocaleString()}
                        </small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="form-hint">{t("admin.emptyActivity")}</p>
                )}
              </article>
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "users" ? (
        <section className="section">
          <div className="admin-toolbar">
            <h2>{t("admin.usersTitle")}</h2>
            <input
              type="search"
              className="admin-search-input"
              placeholder={t("admin.searchUsers")}
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
            />
          </div>
          {users.length === 0 ? (
            <p className="form-hint">{t("admin.emptyUsers")}</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("admin.table.name")}</th>
                    <th>{t("admin.table.email")}</th>
                    <th>{t("admin.table.verified")}</th>
                    <th>{t("admin.table.role")}</th>
                    <th>{t("admin.table.organization")}</th>
                    <th>{t("admin.table.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <Link href={`/admin/users/${user.id}`}>{user.name ?? "—"}</Link>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        {user.emailVerified ? (
                          t("admin.verified")
                        ) : (
                          <span className="admin-badge admin-badge-warning">{t("admin.unverified")}</span>
                        )}
                      </td>
                      <td>
                        <select
                          className="role-select"
                          value={userDrafts[user.id]?.role ?? user.role}
                          onChange={(event) =>
                            setUserDrafts((current) => ({
                              ...current,
                              [user.id]: {
                                ...current[user.id],
                                role: event.target.value,
                                organizationId:
                                  current[user.id]?.organizationId ?? user.organizationId ?? "",
                              },
                            }))
                          }
                        >
                          {roleOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="role-select"
                          value={userDrafts[user.id]?.organizationId ?? user.organizationId ?? ""}
                          onChange={(event) =>
                            setUserDrafts((current) => ({
                              ...current,
                              [user.id]: {
                                role: current[user.id]?.role ?? user.role,
                                organizationId: event.target.value,
                              },
                            }))
                          }
                        >
                          <option value="">{t("admin.noOrganization")}</option>
                          {organizations.map((org) => (
                            <option key={org.id} value={org.id}>
                              {org.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="table-actions">
                        <Button variant="table" type="button" onClick={() => void saveUser(user.id)}>
                          {t("admin.save")}
                        </Button>
                        {!user.emailVerified ? (
                          <Button variant="table" type="button" onClick={() => void verifyUserEmail(user.id)}>
                            {t("admin.verifyEmail")}
                          </Button>
                        ) : null}
                        <Button
                          variant="table"
                          type="button"
                          onClick={() => void removeUser(user.id, user.name ?? user.email)}
                        >
                          {t("admin.remove")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {activeTab === "organizations" ? (
        <section className="section">
          <div className="admin-toolbar">
            <h2>{t("admin.orgsTitle")}</h2>
            <input
              type="search"
              className="admin-search-input"
              placeholder={t("admin.searchOrganizations")}
              value={orgSearch}
              onChange={(event) => setOrgSearch(event.target.value)}
            />
          </div>
          {organizations.length === 0 ? (
            <p className="form-hint">{t("admin.emptyOrganizations")}</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("admin.table.name")}</th>
                    <th>{t("admin.table.plan")}</th>
                    <th>{t("admin.table.status")}</th>
                    <th>{t("admin.table.members")}</th>
                    <th>{t("admin.table.farms")}</th>
                    <th>{t("admin.table.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {organizations.map((org) => (
                    <tr key={org.id}>
                      <td>
                        <Link href={`/admin/organizations/${org.id}`}>{org.name}</Link>
                      </td>
                      <td>
                        <select
                          className="role-select"
                          value={orgDrafts[org.id]?.plan ?? org.plan}
                          onChange={(event) =>
                            setOrgDrafts((current) => ({
                              ...current,
                              [org.id]: {
                                plan: event.target.value,
                                status: current[org.id]?.status ?? org.status,
                              },
                            }))
                          }
                        >
                          {PLAN_OPTIONS.map((plan) => (
                            <option key={plan} value={plan}>
                              {plan}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="role-select"
                          value={orgDrafts[org.id]?.status ?? org.status}
                          onChange={(event) =>
                            setOrgDrafts((current) => ({
                              ...current,
                              [org.id]: {
                                plan: current[org.id]?.plan ?? org.plan,
                                status: event.target.value,
                              },
                            }))
                          }
                        >
                          <option value="active">active</option>
                          <option value="suspended">suspended</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td>{org._count.users}</td>
                      <td>{org._count.farms}</td>
                      <td className="table-actions">
                        <Button variant="table" type="button" onClick={() => void saveOrganization(org.id)}>
                          {t("admin.save")}
                        </Button>
                        <Button
                          variant="table"
                          type="button"
                          onClick={() => void removeOrganization(org.id, org.name)}
                        >
                          {t("admin.remove")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {activeTab === "subscriptions" ? (
        <section className="section">
          <h2>{t("admin.subscriptionsTitle")}</h2>
          {subscriptions.length === 0 ? (
            <p className="form-hint">{t("admin.emptySubscriptions")}</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("admin.table.name")}</th>
                    <th>{t("admin.table.plan")}</th>
                    <th>{t("admin.table.status")}</th>
                    <th>{t("admin.table.organization")}</th>
                    <th>{t("admin.table.email")}</th>
                    <th>{t("admin.table.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((subscription) => (
                    <tr key={subscription.id}>
                      <td>{subscription.user.name}</td>
                      <td>
                        <select
                          className="role-select"
                          value={subscriptionDrafts[subscription.id]?.plan ?? subscription.plan}
                          onChange={(event) =>
                            setSubscriptionDrafts((current) => ({
                              ...current,
                              [subscription.id]: {
                                plan: event.target.value,
                                status: current[subscription.id]?.status ?? subscription.status,
                              },
                            }))
                          }
                        >
                          {PLAN_OPTIONS.map((plan) => (
                            <option key={plan} value={plan}>
                              {plan}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="role-select"
                          value={subscriptionDrafts[subscription.id]?.status ?? subscription.status}
                          onChange={(event) =>
                            setSubscriptionDrafts((current) => ({
                              ...current,
                              [subscription.id]: {
                                plan: current[subscription.id]?.plan ?? subscription.plan,
                                status: event.target.value,
                              },
                            }))
                          }
                        >
                          {SUBSCRIPTION_STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {subscription.organization ? (
                          <Link href={`/admin/organizations/${subscription.organization.id}`}>
                            {subscription.organization.name}
                          </Link>
                        ) : (
                          t("admin.noOrganization")
                        )}
                      </td>
                      <td>{subscription.user.email}</td>
                      <td className="table-actions">
                        <Button
                          variant="table"
                          type="button"
                          onClick={() => void saveSubscription(subscription.id)}
                        >
                          {t("admin.save")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
