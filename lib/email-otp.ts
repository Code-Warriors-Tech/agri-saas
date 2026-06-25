import { randomInt } from "crypto";
import bcrypt from "bcryptjs";

export const EMAIL_OTP_IDENTIFIER_PREFIX = "email-otp:";
export const EMAIL_OTP_EXPIRY_MS = 10 * 60 * 1000;
export const EMAIL_OTP_LENGTH = 6;

export function emailOtpIdentifier(email: string) {
  return `${EMAIL_OTP_IDENTIFIER_PREFIX}${email.trim().toLowerCase()}`;
}

export function isEmailOtpIdentifier(identifier: string) {
  return identifier.startsWith(EMAIL_OTP_IDENTIFIER_PREFIX);
}

export function emailFromOtpIdentifier(identifier: string) {
  return identifier.slice(EMAIL_OTP_IDENTIFIER_PREFIX.length);
}

export function generateEmailOtp() {
  return String(randomInt(0, 1_000_000)).padStart(EMAIL_OTP_LENGTH, "0");
}

export async function hashEmailOtp(code: string) {
  return bcrypt.hash(code, 10);
}

export async function verifyEmailOtp(code: string, hash: string) {
  return bcrypt.compare(code, hash);
}

export function normalizeOtpInput(value: string) {
  return value.replace(/\D/g, "").slice(0, EMAIL_OTP_LENGTH);
}

export function isValidOtpFormat(code: string) {
  return new RegExp(`^\\d{${EMAIL_OTP_LENGTH}}$`).test(code);
}
