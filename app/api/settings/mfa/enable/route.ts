import { NextResponse } from "next/server";
import { requireSuperAdminForMfa } from "../../../../../lib/api-auth";
import { checkTotpRateLimit, normalizeTotpInput, verifyTotp } from "../../../../../lib/mfa";
import { prisma } from "../../../../../lib/prisma";
import { rateLimitResponse } from "../../../../../lib/rate-limit";

export async function POST(request: Request) {
  const auth = await requireSuperAdminForMfa();
  if (auth.error) {
    return auth.error;
  }

  const rateLimit = checkTotpRateLimit(auth.user!.id);
  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.retryAfterSec);
  }

  try {
    const body = (await request.json()) as { code?: string };
    const code = normalizeTotpInput(body.code ?? "");

    const user = await prisma.user.findUnique({
      where: { id: auth.user!.id },
      select: { mfaEnabled: true, mfaSecret: true },
    });

    if (user?.mfaEnabled) {
      return NextResponse.json(
        { error: "Multi-factor authentication is already enabled." },
        { status: 400 },
      );
    }

    if (!user?.mfaSecret) {
      return NextResponse.json(
        { error: "Start the setup flow first — scan the QR code, then confirm a code." },
        { status: 400 },
      );
    }

    if (!(await verifyTotp(code, user.mfaSecret))) {
      return NextResponse.json(
        { error: "That code didn't match. Check your authenticator and try again." },
        { status: 400 },
      );
    }

    await prisma.user.update({
      where: { id: auth.user!.id },
      data: { mfaEnabled: true },
    });

    return NextResponse.json({ mfaEnabled: true });
  } catch (error) {
    console.error("[mfa enable]", error);
    return NextResponse.json(
      { error: "Unable to enable multi-factor authentication. Please try again." },
      { status: 500 },
    );
  }
}
