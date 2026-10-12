import { NextResponse } from "next/server";
import { requireSuperAdminForMfa } from "../../../../../lib/api-auth";
import { buildOtpauthUrl, buildQrDataUrl, generateTotpSecret } from "../../../../../lib/mfa";
import { prisma } from "../../../../../lib/prisma";

export async function POST() {
  const auth = await requireSuperAdminForMfa();
  if (auth.error) {
    return auth.error;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: auth.user!.id },
      select: { mfaEnabled: true, email: true },
    });

    if (user?.mfaEnabled) {
      return NextResponse.json(
        { error: "Multi-factor authentication is already enabled." },
        { status: 400 },
      );
    }

    // Stored as pending: mfaEnabled only flips after the user proves the
    // authenticator works by confirming a code.
    const secret = generateTotpSecret();
    await prisma.user.update({
      where: { id: auth.user!.id },
      data: { mfaSecret: secret, mfaEnabled: false },
    });

    const otpauthUrl = buildOtpauthUrl(user?.email ?? "", secret);
    const qrDataUrl = await buildQrDataUrl(otpauthUrl);

    return NextResponse.json({ secret, otpauthUrl, qrDataUrl });
  } catch (error) {
    console.error("[mfa setup]", error);
    return NextResponse.json(
      { error: "Unable to start multi-factor setup. Please try again." },
      { status: 500 },
    );
  }
}
