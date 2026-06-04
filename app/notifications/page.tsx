"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiAlertTriangle,
  FiBell,
  FiCheckSquare,
  FiCloud,
  FiGrid,
  FiPackage,
} from "react-icons/fi";
import { NotificationSettings } from "../../components/NotificationSettings";
import { PageHeader } from "../../components/PageHeader";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  priority: string;
  read: boolean;
};

const filters = ["All", "Weather", "Inventory", "Harvest", "Tasks", "Pest"] as const;

const typeIcons = {
  weather: FiCloud,
  inventory: FiPackage,
  harvest: FiGrid,
  task: FiCheckSquare,
  pest: FiAlertTriangle,
  system: FiBell,
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>("All");

  useEffect(() => {
    fetch("/api/notifications")
      .then((res) => res.json())
      .then((data: { notifications?: NotificationItem[] }) => {
        setNotifications(
          (data.notifications ?? []).map((n) => ({
            ...n,
            type: n.type.toLowerCase(),
            priority: n.priority.charAt(0).toUpperCase() + n.priority.slice(1),
          }))
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (activeFilter === "All") {
      return notifications;
    }
    const key = activeFilter.toLowerCase();
    if (key === "tasks") {
      return notifications.filter((item) => item.type === "task");
    }
    return notifications.filter((item) => item.type === key);
  }, [activeFilter, notifications]);

  return (
    <div className="page">
      <PageHeader
        title="Notifications & alerts"
        description="Weather alerts, inventory warnings, harvest reminders, task deadlines, and pest notifications."
      />

      <section className="section">
        <div className="notification-filters" role="tablist" aria-label="Notification filters">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-chip${activeFilter === filter ? " active" : ""}`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="form-hint">Loading notifications…</p>
        ) : filtered.length === 0 ? (
          <p className="form-hint">No notifications yet.</p>
        ) : (
          <div className="card-list">
            {filtered.map((notification) => {
              const Icon = typeIcons[notification.type as keyof typeof typeIcons] ?? FiBell;
              return (
                <article
                  className={`notification-card${notification.read ? "" : " unread"}`}
                  key={notification.id}
                >
                  <span className={`notification-type-icon ${notification.type}`} aria-hidden="true">
                    <Icon />
                  </span>
                  <div>
                    <strong>{notification.title}</strong>
                    <p>{notification.message}</p>
                  </div>
                  <span
                    className={`status-pill ${notification.priority === "Urgent" || notification.priority === "High" ? "attention" : "healthy"}`}
                  >
                    {notification.priority}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="section">
        <h2>Delivery preferences</h2>
        <NotificationSettings />
      </section>
    </div>
  );
}
