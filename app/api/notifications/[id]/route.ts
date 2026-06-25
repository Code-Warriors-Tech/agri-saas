import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;
    const body = (await request.json()) as { read?: boolean };

    const existing = await prisma.notification.findFirst({
      where: { id, userId: auth.user!.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    }

    const notification = await prisma.notification.update({
      where: { id },
      data: { read: body.read ?? true },
    });

    return NextResponse.json({ notification });
  } catch (error) {
    console.error("[notifications PATCH]", error);
    return NextResponse.json(
      { error: "Unable to update notification." },
      { status: 500 },
    );
  }
}
