import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  emailFromPasswordResetIdentifier,
  isPasswordResetIdentifier,
  passwordResetIdentifier,
} from "../../../../lib/password-reset";
import { prisma } from "../../../../lib/prisma";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { validatePassword } from "../../../../lib/security";

async function findValidResetToken(token: string) {
  const record = await prisma.verificationToken.findUnique({ where: { token } });

  if (!record || !isPasswordResetIdentifier(record.identifier)) {
    return null;
  }

  if (record.expires < new Date()) {
    await prisma.verificationToken.delete({ where: { token } });
    return null;
  }

  return record;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token")?.trim();

    if (!token) {
      return NextResponse.json({ error: "Reset token is required." }, { status: 400 });
    }

    const record = await findValidResetToken(token);
    if (!record) {
      return NextResponse.json({ error: "Invalid or expired reset link." }, { status: 400 });
    }

    const email = emailFromPasswordResetIdentifier(record.identifier);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user?.password) {
      return NextResponse.json({ error: "This account cannot reset a password here." }, { status: 400 });
    }

    return NextResponse.json({ valid: true, email });
  } catch (error) {
    console.error("[reset-password GET]", error);
    return NextResponse.json({ error: "Unable to validate reset link." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const rateLimited = enforceRateLimit(request, "reset-password", 10, 60 * 60 * 1000);
  if (rateLimited) {
    return rateLimited;
  }

  try {
    const body = (await request.json()) as { token?: string; password?: string };
    const token = body.token?.trim();
    const password = body.password;

    if (!token || !password) {
      return NextResponse.json({ error: "Token and new password are required." }, { status: 400 });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const record = await findValidResetToken(token);
    if (!record) {
      return NextResponse.json({ error: "Invalid or expired reset link." }, { status: 400 });
    }

    const email = emailFromPasswordResetIdentifier(record.identifier);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user?.password) {
      return NextResponse.json({ error: "This account cannot reset a password here." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          emailVerified: new Date(),
        },
      }),
      prisma.verificationToken.deleteMany({
        where: { identifier: passwordResetIdentifier(email) },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Password updated successfully. You can sign in with your new password.",
    });
  } catch (error) {
    console.error("[reset-password POST]", error);
    return NextResponse.json({ error: "Unable to reset password. Please try again later." }, { status: 500 });
  }
}
