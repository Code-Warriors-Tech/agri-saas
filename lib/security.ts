import { randomBytes } from "crypto";

export { PASSWORD_MIN_LENGTH, validatePassword } from "./password-policy";

export function generateSecureToken(byteLength = 32) {
  return randomBytes(byteLength).toString("base64url");
}

export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) {
    return "invited user";
  }
  const visible = local.length <= 2 ? "*" : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Restrict in-app/email links to same-origin relative paths. */
export function normalizeActionUrl(path: string | undefined | null, fallback = "/notifications") {
  if (!path?.trim()) {
    return fallback;
  }

  const trimmed = path.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("://") ||
    trimmed.includes("\\")
  ) {
    return fallback;
  }

  return trimmed;
}

/** Cap untrusted user text before LLM or notification delivery. */
export function clampText(value: string, maxLength: number) {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Paid plans require payment integration; only exposed for server-side webhook use later. */
export const SELF_SERVICE_PLANS = ["free"] as const;

export function isSelfServicePlan(plan: string) {
  return SELF_SERVICE_PLANS.includes(plan as (typeof SELF_SERVICE_PLANS)[number]);
}
