import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import { checkRateLimit } from "./rate-limit";

export const TOTP_ISSUER = "AgriSaaS";

// Allow ±1 time step (30s each) for clock drift, the common authenticator default.

export function generateTotpSecret() {
  return generateSecret({ length: 20 });
}

export function buildOtpauthUrl(email: string, secret: string) {
  return generateURI({
    issuer: TOTP_ISSUER,
    label: email.trim().toLowerCase(),
    secret,
  });
}

export async function buildQrDataUrl(otpauthUrl: string) {
  return QRCode.toDataURL(otpauthUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 220,
  });
}

export function normalizeTotpInput(value: string) {
  return value.replace(/[\s-]/g, "").slice(0, 8);
}

export function isValidTotpFormat(code: string) {
  return /^\d{6}$/.test(code);
}

export async function verifyTotp(code: string, secret: string) {
  if (!isValidTotpFormat(normalizeTotpInput(code))) {
    return false;
  }
  try {
    const result = await verify({
      token: normalizeTotpInput(code),
      secret,
      epochTolerance: 30,
    });
    return result.valid;
  } catch {
    return false;
  }
}

// Shared throttle for code verification attempts (setup confirm, disable, login).
export function checkTotpRateLimit(userKey: string) {
  return checkRateLimit(`mfa:${userKey}`, 8, 15 * 60 * 1000);
}
