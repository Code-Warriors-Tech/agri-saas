import { NextResponse } from "next/server";
import { requireSuperAdminForMfa } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const auth = await requireSuperAdminForMfa();
  if (auth.error) {
    return auth.error;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: auth.user!.id },
      select: { mfaEnabled: true, mfaSecret: true },
    });

    return NextResponse.json({
      mfaEnabled: user?.mfaEnabled ?? false,
      hasPendingSecret: Boolean(user?.mfaSecret) && !user?.mfaEnabled,
    });
  } catch (error) {
    console.error("[mfa status]", error);
    return NextResponse.json({ error: "Unable to load MFA status." }, { status: 500 });
  }
}
