"use client";

import { useMemo, useState } from "react";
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

const notifications = [
  {
    id: "1",
    type: "inventory",
    title: "Low inventory alert",
    message: "NPK fertilizer is below the reorder threshold.",
    priority: "High",
    unread: true,
  },
  {
    id: "2",
    type: "harvest",
    title: "Harvest reminder",
    message: "Cassava harvest needs equipment and labour scheduling.",
    priority: "Normal",
    unread: true,
  },
  {
    id: "3",
    type: "weather",
    title: "Weather alert",
    message: "High wind expected tomorrow — secure irrigation lines.",
    priority: "High",
    unread: false,
  },
  {
    id: "4",
    type: "task",
    title: "Task deadline",
    message: "Irrigation inspection due in 2 days.",
    priority: "Normal",
    unread: false,
  },
  {
    id: "5",
    type: "pest",
    title: "Pest outbreak alert",
    message: "Fall armyworm detected on South Plot B.",
    priority: "Urgent",
    unread: true,
  },
];

const filters = ["All", "Weather", "Inventory", "Harvest", "Tasks", "Pest"] as const;

const typeIcons = {
  weather: FiCloud,
  inventory: FiPackage,
  harvest: FiGrid,
  task: FiCheckSquare,
  pest: FiAlertTriangle,
};

export default function NotificationsPage() {
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>("All");

  const filtered = useMemo(() => {
    if (activeFilter === "All") {
      return notifications;
    }
    const key = activeFilter.toLowerCase();
    if (key === "tasks") {
      return notifications.filter((item) => item.type === "task");
    }
    return notifications.filter((item) => item.type === key);
  }, [activeFilter]);

  return (
    <div className="page">
      <PageHeader
        title="Notifications & alerts"
        description="Weather alerts, inventory warnings, harvest reminders, task deadlines, and pest outbreak notifications."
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

        <div className="card-list">
          {filtered.map((notification) => {
            const Icon = typeIcons[notification.type as keyof typeof typeIcons] ?? FiBell;
            return (
              <article
                className={`notification-card${notification.unread ? " unread" : ""}`}
                key={notification.id}
              >
                <span className={`notification-type-icon ${notification.type}`} aria-hidden="true">
                  <Icon />
                </span>
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                </div>
                <span className={`status-pill ${notification.priority === "Urgent" || notification.priority === "High" ? "attention" : "healthy"}`}>
                  {notification.priority}
                </span>
              </article>
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2>Delivery preferences</h2>
        <NotificationSettings />
      </section>
    </div>
  );
}
