import { NextResponse } from "next/server";
import { buildAppUrl, sendEmail } from "../../../../lib/email";
import {
  PASSWORD_RESET_EXPIRY_MS,
  passwordResetIdentifier,
} from "../../../../lib/password-reset";
import { mapDatabaseError } from "../../../../lib/prisma-errors";
import { prisma } from "../../../../lib/prisma";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { generateSecureToken } from "../../../../lib/security";

const GENERIC_SUCCESS =
  "If an account exists for that email, we sent a password reset link. Check your inbox.";

function resetEmailHtml(name: string, resetUrl: string) {
  const safeName = name.replace(/[<>&"']/g, "");
  return `<p>Hi ${safeName},</p><p>We received a request to reset your password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 1 hour. If you did not request this, you can ignore this email.</p>`;
}

export async function POST(request: Request) {
  const rateLimited = enforceRateLimit(request, "forgot-password", 5, 60 * 60 * 1000);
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

    if (user?.password) {
      const token = generateSecureToken(32);
      const expires = new Date(Date.now() + PASSWORD_RESET_EXPIRY_MS);
      const identifier = passwordResetIdentifier(email);

      await prisma.verificationToken.deleteMany({ where: { identifier } });
      await prisma.verificationToken.create({
        data: { identifier, token, expires },
      });

      const resetUrl = buildAppUrl(`/reset-password?token=${encodeURIComponent(token)}`, request);

      await sendEmail({
        to: email,
        subject: "Reset your AgriSaaS password",
        html: resetEmailHtml(user.name, resetUrl),
        text: `Reset your AgriSaaS password: ${resetUrl}`,
      });
    }

    return NextResponse.json({ success: true, message: GENERIC_SUCCESS });
  } catch (error) {
    console.error("[forgot-password]", error);
    return NextResponse.json(
      { error: mapDatabaseError(error, "Unable to send reset email. Please try again later.") },
      { status: 500 },
    );
  }
}
