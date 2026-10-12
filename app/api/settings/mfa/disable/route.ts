import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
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
    const body = (await request.json()) as { password?: string; code?: string };
    const password = body.password ?? "";
    const code = normalizeTotpInput(body.code ?? "");

    const user = await prisma.user.findUnique({
      where: { id: auth.user!.id },
      select: { password: true, mfaEnabled: true, mfaSecret: true },
    });

    if (!user?.mfaEnabled) {
      return NextResponse.json(
        { error: "Multi-factor authentication is not enabled." },
        { status: 400 },
      );
    }

    const passwordValid =
      user.password != null && password.length > 0 && await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return NextResponse.json({ error: "Incorrect password." }, { status: 400 });
    }

    if (!(await verifyTotp(code, user.mfaSecret ?? ""))) {
      return NextResponse.json(
        { error: "That code didn't match. Check your authenticator and try again." },
        { status: 400 },
      );
    }

    await prisma.user.update({
      where: { id: auth.user!.id },
      data: { mfaEnabled: false, mfaSecret: null },
    });

    // Super admins are forced straight back into enrollment — disabling is a
    // reset, not an opt-out.
    return NextResponse.json({ mfaEnabled: false });
  } catch (error) {
    console.error("[mfa disable]", error);
    return NextResponse.json(
      { error: "Unable to disable multi-factor authentication. Please try again." },
      { status: 500 },
    );
  }
}
