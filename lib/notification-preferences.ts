import { NotificationType } from "@prisma/client";
import { prisma } from "./prisma";

export const DELIVERY_MODES = ["Email", "SMS", "WhatsApp", "In-app"] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export type NotificationPreferences = {
  irrigation: boolean;
  harvest: boolean;
  inventory: boolean;
  deliveryModes: DeliveryMode[];
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  irrigation: true,
  harvest: true,
  inventory: false,
  deliveryModes: ["Email", "In-app"],
};

type AlertCategory = "irrigation" | "harvest" | "inventory" | "general";

function isDeliveryMode(value: string): value is DeliveryMode {
  return DELIVERY_MODES.includes(value as DeliveryMode);
}

export function parseNotificationPreferences(raw: unknown): NotificationPreferences {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }

  const record = raw as Record<string, unknown>;
  const deliveryModes = Array.isArray(record.deliveryModes)
    ? record.deliveryModes.filter((mode): mode is DeliveryMode => typeof mode === "string" && isDeliveryMode(mode))
    : DEFAULT_NOTIFICATION_PREFERENCES.deliveryModes;

  return {
    irrigation: record.irrigation !== false,
    harvest: record.harvest !== false,
    inventory: record.inventory === true,
    deliveryModes: deliveryModes.length > 0 ? deliveryModes : DEFAULT_NOTIFICATION_PREFERENCES.deliveryModes,
  };
}

export function getAlertCategory(type: NotificationType): AlertCategory {
  switch (type) {
    case NotificationType.INVENTORY:
      return "inventory";
    case NotificationType.HARVEST:
      return "harvest";
    case NotificationType.WEATHER:
    case NotificationType.ALERT:
      return "irrigation";
    default:
      return "general";
  }
}

export function shouldDeliverForCategory(preferences: NotificationPreferences, category: AlertCategory) {
  if (category === "general") {
    return true;
  }
  return preferences[category] === true;
}

export function needsPhoneForChannels(deliveryModes: DeliveryMode[]) {
  return deliveryModes.includes("SMS") || deliveryModes.includes("WhatsApp");
}

export function normalizePhone(phone: string) {
  const trimmed = phone.trim();
  if (!trimmed) {
    return "";
  }
  const digits = trimmed.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) {
    return digits;
  }
  if (digits.startsWith("00")) {
    return `+${digits.slice(2)}`;
  }
  return `+${digits.replace(/^0+/, "")}`;
}

export function isValidPhone(phone: string) {
  const normalized = normalizePhone(phone);
  return /^\+[1-9]\d{7,14}$/.test(normalized);
}

export function isPreferenceNotification(metadata: unknown) {
  if (!metadata || typeof metadata !== "object") {
    return false;
  }

  const record = metadata as Record<string, unknown>;
  return (
    "deliveryModes" in record ||
    "irrigation" in record ||
    "harvest" in record ||
    "inventory" in record
  );
}

export async function getUserNotificationPreferences(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { notificationPreferences: true, phone: true, email: true },
  });

  if (!user) {
    return { preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES }, phone: null, email: null };
  }

  if (user.notificationPreferences) {
    return {
      preferences: parseNotificationPreferences(user.notificationPreferences),
      phone: user.phone,
      email: user.email,
    };
  }

  const legacy = await prisma.notification.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { metadata: true },
  });

  if (legacy?.metadata && isPreferenceNotification(legacy.metadata)) {
    const metadata = legacy.metadata as Record<string, unknown>;
    const preferences = parseNotificationPreferences({
      irrigation: metadata.irrigation,
      harvest: metadata.harvest,
      inventory: metadata.inventory,
      deliveryModes: metadata.deliveryModes,
    });

    await prisma.user.update({
      where: { id: userId },
      data: { notificationPreferences: preferences },
    });

    return { preferences, phone: user.phone, email: user.email };
  }

  return {
    preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    phone: user.phone,
    email: user.email,
  };
}

export async function saveUserNotificationPreferences(
  userId: string,
  preferences: NotificationPreferences,
  phone?: string | null,
) {
  const data: { notificationPreferences: NotificationPreferences; phone?: string | null } = {
    notificationPreferences: preferences,
  };

  if (phone !== undefined) {
    data.phone = phone ? normalizePhone(phone) : null;
  }

  await prisma.user.update({
    where: { id: userId },
    data,
  });
}
