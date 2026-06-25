import { NextResponse } from "next/server";
import { NotificationType } from "@prisma/client";
import { requireAuth } from "../../../lib/api-auth";
import { isPreferenceNotification } from "../../../lib/create-notification";
import { prisma } from "../../../lib/prisma";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unreadOnly") === "true";

    const rows = await prisma.notification.findMany({
      where: {
        userId: auth.user!.id,
        ...(unreadOnly ? { read: false } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    const notifications = rows.filter((row) => !isPreferenceNotification(row.metadata));
    const unreadCount = notifications.filter((row) => !row.read).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch notifications." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const body = (await request.json()) as {
      title?: string;
      message?: string;
      type?: string;
      irrigation?: boolean;
      harvest?: boolean;
      inventory?: boolean;
      delivery?: string;
      deliveryModes?: string[];
    };

    const isPreferenceUpdate =
      typeof body.irrigation === "boolean" ||
      typeof body.harvest === "boolean" ||
      typeof body.inventory === "boolean" ||
      typeof body.delivery === "string" ||
      Array.isArray(body.deliveryModes);

    const deliveryModes =
      body.deliveryModes?.filter(Boolean) ??
      (body.delivery ? [body.delivery] : ["Email", "In-app"]);

    const title = body.title?.trim() || (isPreferenceUpdate ? "Notification preferences updated" : "");
    const message =
      body.message?.trim() ||
      (isPreferenceUpdate
        ? `Alerts will be delivered via ${deliveryModes.join(", ")}.`
        : "");
    const requestedType = body.type?.trim().toUpperCase();
    const type = requestedType && requestedType in NotificationType
      ? (requestedType as NotificationType)
      : NotificationType.SYSTEM;

    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message are required." },
        { status: 400 }
      );
    }

    const notification = await prisma.notification.create({
      data: {
        title,
        message,
        type,
        userId: auth.user!.id,
        metadata: isPreferenceUpdate
          ? {
              irrigation: body.irrigation,
              harvest: body.harvest,
              inventory: body.inventory,
              deliveryModes,
            }
          : undefined,
      },
    });

    if (isPreferenceUpdate) {
      return NextResponse.json({
        success: true,
        message: "Notification preferences updated.",
        notification,
      });
    }

    return NextResponse.json({ success: true, notification }, { status: 201 });
  } catch (error) {
    console.error("[notifications POST]", error);
    return NextResponse.json(
      { error: "Unable to save notification settings." },
      { status: 500 }
    );
  }
}
