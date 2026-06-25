import { NextResponse } from "next/server";
import { mapDatabaseError } from "../../../../lib/prisma-errors";
import { prisma } from "../../../../lib/prisma";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { createAndSendEmailOtp } from "../../../../lib/send-email-otp";

const GENERIC_SUCCESS =
  "If an account exists for that email, we sent a verification code. Check your inbox.";

export async function POST(request: Request) {
  const rateLimited = enforceRateLimit(request, "send-verification", 5, 60 * 60 * 1000);
  if (rateLimited) {
    return rateLimited;
  }

  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ success: true, message: GENERIC_SUCCESS });
    }

    if (user.emailVerified) {
      return NextResponse.json({ success: true, message: "Email is already verified." });
    }

    await createAndSendEmailOtp(email, user.name, request);

    return NextResponse.json({
      success: true,
      message: "Verification code sent. Check your inbox (and spam folder).",
    });
  } catch (error) {
    console.error("[send-verification]", error);
    return NextResponse.json(
      { error: mapDatabaseError(error, "Unable to send verification code.") },
      { status: 500 },
    );
  }
}
