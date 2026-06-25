import { NextResponse } from "next/server";
import { requireSuperAdmin } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const subscriptions = await prisma.subscription.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true, plan: true } },
      },
    });

    return NextResponse.json({ subscriptions });
  } catch (error) {
    console.error("[admin subscriptions]", error);
    return NextResponse.json({ error: "Unable to fetch subscriptions." }, { status: 500 });
  }
}
