import { isPreferenceNotification } from "./notification-preferences";
import { prisma } from "./prisma";

export async function listNotificationsForUser(userId: string) {
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const notifications = rows.filter((row) => !isPreferenceNotification(row.metadata));
  const unreadCount = notifications.filter((row) => !row.read).length;

  return { notifications, unreadCount };
}
