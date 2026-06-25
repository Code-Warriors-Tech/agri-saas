import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { generateSecureToken } from "../../../../lib/security";
import { buildAppUrl, sendEmail } from "../../../../lib/email";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ success: true, message: "If an account exists, a verification email was sent." });
    }

    if (user.emailVerified) {
      return NextResponse.json({ success: true, message: "Email is already verified." });
    }

    const token = generateSecureToken(32);
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.verificationToken.deleteMany({ where: { identifier: email } });
    await prisma.verificationToken.create({
      data: { identifier: email, token, expires },
    });

    const verifyUrl = buildAppUrl(`/verify-email?token=${encodeURIComponent(token)}`, request);

    await sendEmail({
      to: email,
      subject: "Verify your AgriSaaS account",
      html: `<p>Hi ${user.name},</p><p>Please verify your email to access AgriSaaS:</p><p><a href="${verifyUrl}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
      text: `Verify your AgriSaaS account: ${verifyUrl}`,
    });

    return NextResponse.json({ success: true, message: "Verification email sent." });
  } catch (error) {
    console.error("[send-verification]", error);
    return NextResponse.json({ error: "Unable to send verification email." }, { status: 500 });
  }
}
