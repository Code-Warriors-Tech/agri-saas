import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  const notifications = await prisma.notification.findMany({
    where: { userId: auth.user!.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const latest = notifications.find(
    (item) => item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata)
  );

  const metadata = (latest?.metadata ?? {}) as Record<string, unknown>;
  const deliveryModes = Array.isArray(metadata.deliveryModes)
    ? (metadata.deliveryModes as string[])
    : metadata.delivery
      ? [String(metadata.delivery)]
      : ["Email", "In-app"];

  return NextResponse.json({
    preferences: {
      irrigation: metadata.irrigation !== false,
      harvest: metadata.harvest !== false,
      inventory: metadata.inventory === true,
      deliveryModes,
    },
  });
}
