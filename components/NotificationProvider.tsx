"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthProvider";

export type InAppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  priority: string;
  read: boolean;
  actionUrl?: string | null;
  createdAt: string;
};

type NotificationContextValue = {
  notifications: InAppNotification[];
  unreadCount: number;
  loading: boolean;
  refresh: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

function mapNotification(row: InAppNotification): InAppNotification {
  return {
    ...row,
    type: row.type.toLowerCase(),
    priority: row.priority.charAt(0).toUpperCase() + row.priority.slice(1),
  };
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isReady } = useAuth();
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/notifications");
      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as {
        notifications?: InAppNotification[];
        unreadCount?: number;
      };

      setNotifications((data.notifications ?? []).map(mapNotification));
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // Ignore transient fetch errors; the next poll will retry.
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isReady || !isAuthenticated) {
      return;
    }

    const source = new EventSource("/api/notifications/stream");
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as {
          notifications?: InAppNotification[];
          unreadCount?: number;
        };
        setNotifications((data.notifications ?? []).map(mapNotification));
        setUnreadCount(data.unreadCount ?? 0);
        setLoading(false);
      } catch {
        // Ignore malformed frames; the next push sends a fresh snapshot.
      }
    };
    source.onerror = () => {
      // EventSource reconnects on its own (server hints retry: 5000).
      setLoading(false);
    };

    return () => source.close();
  }, [isReady, isAuthenticated]);

  const markAsRead = useCallback(
    async (id: string) => {
      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: true }),
      });

      if (!response.ok) {
        return;
      }

      setNotifications((current) =>
        current.map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    },
    [],
  );

  const markAllAsRead = useCallback(async () => {
    const response = await fetch("/api/notifications/read-all", { method: "POST" });
    if (!response.ok) {
      return;
    }

    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      refresh,
      markAsRead,
      markAllAsRead,
    }),
    [loading, markAllAsRead, markAsRead, notifications, refresh, unreadCount],
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return context;
}
