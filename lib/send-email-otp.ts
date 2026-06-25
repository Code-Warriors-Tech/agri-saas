import { prisma } from "./prisma";
import { buildAppUrl, sendEmail } from "./email";
import {
  EMAIL_OTP_EXPIRY_MS,
  emailOtpIdentifier,
  generateEmailOtp,
  hashEmailOtp,
} from "./email-otp";

export async function createAndSendEmailOtp(email: string, name: string, request?: Request) {
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateEmailOtp();
  const hashedCode = await hashEmailOtp(code);
  const identifier = emailOtpIdentifier(normalizedEmail);
  const expires = new Date(Date.now() + EMAIL_OTP_EXPIRY_MS);

  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: { identifier, token: hashedCode, expires },
  });

  const verifyUrl = buildAppUrl(
    `/verify-email?email=${encodeURIComponent(normalizedEmail)}`,
    request,
  );

  await sendEmail({
    to: normalizedEmail,
    subject: "Your AgriSaaS verification code",
    html: `<p>Hi ${name},</p><p>Your email verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p>This code expires in 10 minutes.</p><p>You can also enter it at <a href="${verifyUrl}">${verifyUrl}</a>.</p>`,
    text: `Your AgriSaaS verification code is ${code}. It expires in 10 minutes. Verify at: ${verifyUrl}`,
  });
}
