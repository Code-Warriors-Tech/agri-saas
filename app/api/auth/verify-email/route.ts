import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { mapDatabaseError } from "../../../../lib/prisma-errors";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import {
  emailOtpIdentifier,
  isEmailOtpIdentifier,
  isValidOtpFormat,
  normalizeOtpInput,
  verifyEmailOtp,
} from "../../../../lib/email-otp";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token")?.trim();

    if (!token) {
      return NextResponse.json({ error: "Verification token is required." }, { status: 400 });
    }

    const record = await prisma.verificationToken.findUnique({ where: { token } });
    if (!record || record.expires < new Date() || isEmailOtpIdentifier(record.identifier)) {
      return NextResponse.json({ error: "Invalid or expired verification link." }, { status: 400 });
    }

    await prisma.user.update({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    });

    await prisma.verificationToken.delete({ where: { token } });

    return NextResponse.json({ success: true, message: "Email verified successfully." });
  } catch (error) {
    console.error("[verify-email GET]", error);
    return NextResponse.json(
      { error: mapDatabaseError(error, "Unable to verify email.") },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const rateLimited = enforceRateLimit(request, "verify-email-otp", 15, 60 * 60 * 1000);
  if (rateLimited) {
    return rateLimited;
  }

  try {
    const body = (await request.json()) as { email?: string; code?: string };
    const email = body.email?.trim().toLowerCase();
    const code = normalizeOtpInput(body.code ?? "");

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    if (!isValidOtpFormat(code)) {
      return NextResponse.json({ error: "Enter a valid 6-digit verification code." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Invalid or expired verification code." }, { status: 400 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ success: true, message: "Email is already verified." });
    }

    const record = await prisma.verificationToken.findFirst({
      where: { identifier: emailOtpIdentifier(email) },
      orderBy: { expires: "desc" },
    });

    if (!record || record.expires < new Date()) {
      if (record) {
        await prisma.verificationToken.deleteMany({ where: { identifier: emailOtpIdentifier(email) } });
      }
      return NextResponse.json({ error: "Invalid or expired verification code." }, { status: 400 });
    }

    const valid = await verifyEmailOtp(code, record.token);
    if (!valid) {
      return NextResponse.json({ error: "Invalid or expired verification code." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      }),
      prisma.verificationToken.deleteMany({ where: { identifier: emailOtpIdentifier(email) } }),
    ]);

    return NextResponse.json({ success: true, message: "Email verified successfully." });
  } catch (error) {
    console.error("[verify-email POST]", error);
    return NextResponse.json(
      { error: mapDatabaseError(error, "Unable to verify email.") },
      { status: 500 },
    );
  }
}
