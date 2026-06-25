import { NotificationType, Prisma } from "@prisma/client";
import { createInAppNotification } from "./create-notification";

export async function logSuperAdminAction(input: {
  superAdminId: string;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
}) {
  await createInAppNotification({
    userId: input.superAdminId,
    title: input.title,
    message: input.message,
    type: NotificationType.SYSTEM,
    priority: "normal",
    actionUrl: "/admin",
    metadata: input.metadata,
  });
}
