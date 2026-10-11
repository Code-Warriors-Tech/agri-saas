import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { listNotificationsForUser } from "../../../lib/notifications-list";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unreadOnly") === "true";

    const { notifications, unreadCount } = await listNotificationsForUser(auth.user!.id);

    if (unreadOnly) {
      const unread = notifications.filter((row) => !row.read);
      return NextResponse.json({ notifications: unread, unreadCount });
    }

    return NextResponse.json({ notifications, unreadCount });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch notifications." },
      { status: 500 }
    );
  }
}
