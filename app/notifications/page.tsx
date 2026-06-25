"use client";

import { useRouter } from "next/navigation";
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
import { useLanguage } from "../../components/LanguageSelector";
import { useNotifications, type InAppNotification } from "../../components/NotificationProvider";

const filterKeys = [
  "notifications.filters.all",
  "notifications.filters.weather",
  "notifications.filters.inventory",
  "notifications.filters.harvest",
  "notifications.filters.tasks",
  "notifications.filters.pest",
] as const;

export default function NotificationsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { notifications, loading, markAsRead, markAllAsRead, refresh } = useNotifications();
  const [activeFilter, setActiveFilter] = useState(0);

  const filtered = useMemo(() => {
    const filterValues = ["all", "weather", "inventory", "harvest", "tasks", "pest"] as const;
    const key = filterValues[activeFilter];
    if (key === "all") {
      return notifications;
    }
    if (key === "tasks") {
      return notifications.filter((item) => item.type === "task");
    }
    return notifications.filter((item) => item.type === key);
  }, [activeFilter, notifications]);

  const typeIcons = {
    weather: FiCloud,
    inventory: FiPackage,
    harvest: FiGrid,
    task: FiCheckSquare,
    pest: FiAlertTriangle,
    system: FiBell,
  };

  async function handleNotificationClick(notification: InAppNotification) {
    if (!notification.read) {
      await markAsRead(notification.id);
    }

    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  }

  return (
    <div className="page">
      <PageHeader
        title={t("notifications.title")}
        description={t("notifications.description")}
        showRole={false}
        actions={
          notifications.some((item) => !item.read) ? (
            <button type="button" className="notification-mark-all" onClick={() => void markAllAsRead()}>
              {t("notifications.markAllRead")}
            </button>
          ) : null
        }
      />

      <section className="section">
        <div className="notification-filters" role="tablist" aria-label={t("notifications.title")}>
          {filterKeys.map((filterKey, index) => (
            <button
              key={filterKey}
              type="button"
              className={`filter-chip${activeFilter === index ? " active" : ""}`}
              onClick={() => setActiveFilter(index)}
            >
              {t(filterKey)}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="form-hint">{t("notifications.loading")}</p>
        ) : filtered.length === 0 ? (
          <p className="form-hint">{t("notifications.empty")}</p>
        ) : (
          <div className="card-list">
            {filtered.map((notification) => {
              const Icon = typeIcons[notification.type as keyof typeof typeIcons] ?? FiBell;
              return (
                <article
                  className={`notification-card${notification.read ? "" : " unread"}`}
                  key={notification.id}
                >
                  <button
                    type="button"
                    className="notification-card-button"
                    onClick={() => void handleNotificationClick(notification)}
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
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="section">
        <h2>{t("notifications.deliveryPreferences")}</h2>
        <NotificationSettings onSaved={() => void refresh()} />
      </section>
    </div>
  );
}
