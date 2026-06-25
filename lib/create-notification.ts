import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "./prisma";

type CreateNotificationInput = {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  priority?: string;
  actionUrl?: string;
  metadata?: Prisma.InputJsonValue;
};

export async function createInAppNotification(input: CreateNotificationInput) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      message: input.message,
      type: input.type ?? NotificationType.SYSTEM,
      priority: input.priority ?? "normal",
      actionUrl: input.actionUrl,
      metadata: input.metadata,
    },
  });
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
