import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function POST() {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const result = await prisma.notification.updateMany({
      where: { userId: auth.user!.id, read: false },
      data: { read: true },
    });

    return NextResponse.json({ success: true, updated: result.count });
  } catch (error) {
    console.error("[notifications read-all]", error);
    return NextResponse.json(
      { error: "Unable to mark notifications as read." },
      { status: 500 },
    );
  }
}
