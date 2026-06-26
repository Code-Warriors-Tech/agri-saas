import { NotificationType, Prisma } from "@prisma/client";
import { buildAppUrl, sendEmail } from "./email";
import { normalizeActionUrl, escapeHtml } from "./security";
import { prisma } from "./prisma";
import {
  getAlertCategory,
  getUserNotificationPreferences,
  shouldDeliverForCategory,
} from "./notification-preferences";
import { sendSms } from "./sms";
import { sendWhatsApp } from "./whatsapp";

type DeliverNotificationInput = {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  priority?: string;
  actionUrl?: string;
  metadata?: Prisma.InputJsonValue;
};

function buildAlertEmailHtml(input: DeliverNotificationInput, actionUrl?: string) {
  const link = actionUrl ? buildAppUrl(actionUrl) : buildAppUrl("/notifications");
  const title = escapeHtml(input.title);
  const message = escapeHtml(input.message);
  return `
    <p>Hi,</p>
    <p><strong>${title}</strong></p>
    <p>${message}</p>
    <p><a href="${link}">View in AgriSaaS</a></p>
  `;
}

function buildSmsContent(title: string, message: string, actionUrl?: string) {
  const link = actionUrl ? buildAppUrl(actionUrl) : buildAppUrl("/notifications");
  return `${title}: ${message} ${link}`;
}

export async function deliverNotification(input: DeliverNotificationInput) {
  const type = input.type ?? NotificationType.SYSTEM;
  const actionUrl = normalizeActionUrl(input.actionUrl);
  const { preferences, phone, email } = await getUserNotificationPreferences(input.userId);
  const category = getAlertCategory(type);

  if (!shouldDeliverForCategory(preferences, category)) {
    return null;
  }

  const channels = preferences.deliveryModes;
  let notification = null;

  if (channels.includes("In-app")) {
    notification = await prisma.notification.create({
      data: {
        userId: input.userId,
        title: input.title,
        message: input.message,
        type,
        priority: input.priority ?? "normal",
        actionUrl,
        metadata: input.metadata,
      },
    });
  }

  const deliveryErrors: string[] = [];

  if (channels.includes("Email") && email) {
    try {
      await sendEmail({
        to: email,
        subject: `[AgriSaaS] ${input.title}`,
        html: buildAlertEmailHtml(input, actionUrl),
        text: `${input.title}\n\n${input.message}`,
      });
    } catch (error) {
      deliveryErrors.push(error instanceof Error ? error.message : "Email delivery failed");
    }
  }

  if ((channels.includes("SMS") || channels.includes("WhatsApp")) && !phone) {
    deliveryErrors.push("Add a mobile number in notification settings to receive SMS or WhatsApp alerts.");
  }

  if (channels.includes("SMS") && phone) {
    try {
      await sendSms({
        to: phone,
        content: buildSmsContent(input.title, input.message, actionUrl),
      });
    } catch (error) {
      deliveryErrors.push(error instanceof Error ? error.message : "SMS delivery failed");
    }
  }

  if (channels.includes("WhatsApp") && phone) {
    try {
      await sendWhatsApp({
        to: phone,
        title: input.title,
        message: input.message,
      });
    } catch (error) {
      deliveryErrors.push(error instanceof Error ? error.message : "WhatsApp delivery failed");
    }
  }

  if (deliveryErrors.length > 0) {
    console.error("[deliver-notification]", { userId: input.userId, errors: deliveryErrors });
  }

  return notification;
}
