import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { isPreferenceNotification } from "../../../lib/notification-preferences";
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
