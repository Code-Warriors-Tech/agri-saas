"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiBell,
  FiCheckSquare,
  FiCloud,
  FiGrid,
  FiPackage,
} from "react-icons/fi";
import { getDateLocale, type Locale } from "../lib/i18n";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";
import { type InAppNotification, useNotifications } from "./NotificationProvider";

const typeIcons = {
  weather: FiCloud,
  inventory: FiPackage,
  harvest: FiGrid,
  task: FiCheckSquare,
  pest: FiAlertTriangle,
  system: FiBell,
  alert: FiAlertTriangle,
} as const;

function formatRelativeTime(value: string, locale: Locale) {
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) {
    return "now";
  }
  if (diffMinutes < 60) {
    return `${diffMinutes}m`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h`;
  }

  return date.toLocaleDateString(getDateLocale(locale), {
    month: "short",
    day: "numeric",
  });
}

export function InAppNotificationBell() {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const recent = notifications.slice(0, 8);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  async function handleNotificationClick(notification: InAppNotification) {
    if (!notification.read) {
      await markAsRead(notification.id);
    }

    setIsOpen(false);

    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  }

  return (
    <div className="in-app-notifications" ref={panelRef}>
      <Button
        variant="secondary"
        type="button"
        className="notification-bell-button"
        aria-label={t("notifications.bellAria", { count: unreadCount })}
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => setIsOpen((current) => !current)}
      >
        <FiBell aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="notification-badge" aria-hidden="true">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </Button>

      {isOpen ? (
        <div className="notification-panel" role="dialog" aria-label={t("notifications.panelTitle")}>
          <div className="notification-panel-header">
            <strong>{t("notifications.panelTitle")}</strong>
            {unreadCount > 0 ? (
              <button type="button" className="notification-mark-all" onClick={() => void markAllAsRead()}>
                {t("notifications.markAllRead")}
              </button>
            ) : null}
          </div>

          <div className="notification-panel-body">
            {loading ? (
              <p className="notification-panel-empty">{t("notifications.loading")}</p>
            ) : recent.length === 0 ? (
              <p className="notification-panel-empty">{t("notifications.empty")}</p>
            ) : (
              <ul className="notification-panel-list">
                {recent.map((notification) => {
                  const Icon =
                    typeIcons[notification.type as keyof typeof typeIcons] ?? FiBell;

                  return (
                    <li key={notification.id}>
                      <button
                        type="button"
                        className={`notification-panel-item${notification.read ? "" : " unread"}`}
                        onClick={() => void handleNotificationClick(notification)}
                      >
                        <span
                          className={`notification-type-icon ${notification.type}`}
                          aria-hidden="true"
                        >
                          <Icon />
                        </span>
                        <span className="notification-panel-copy">
                          <span className="notification-panel-title">{notification.title}</span>
                          <span className="notification-panel-message">{notification.message}</span>
                        </span>
                        <span className="notification-panel-time">
                          {formatRelativeTime(notification.createdAt, locale)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="notification-panel-footer">
            <Link href="/notifications" className="notification-view-all" onClick={() => setIsOpen(false)}>
              {t("notifications.viewAll")}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
