import { NotificationType, Prisma } from "@prisma/client";
import { deliverNotification } from "./deliver-notification";

export async function logSuperAdminAction(input: {
  superAdminId: string;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
}) {
  await deliverNotification({
    userId: input.superAdminId,
    title: input.title,
    message: input.message,
    type: NotificationType.SYSTEM,
    priority: "normal",
    actionUrl: "/admin",
    metadata: input.metadata,
  });
}
