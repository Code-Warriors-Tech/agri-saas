import { looksLikeInternalError, looksLikeJsonParseError } from "./http-errors";

export const INCORRECT_CREDENTIALS_MESSAGE = "Incorrect credentials";
export const EMAIL_NOT_VERIFIED_MESSAGE = "Please verify your email before signing in.";
export const AUTH_UNAVAILABLE_MESSAGE = "Unable to sign in right now. Please try again later.";
export const MFA_REQUIRED_MESSAGE = "Enter your authenticator code to finish signing in.";
export const INVALID_TOTP_MESSAGE = "That authenticator code didn't match. Try again.";

const SAFE_AUTH_MESSAGES = new Set([
  INCORRECT_CREDENTIALS_MESSAGE,
  EMAIL_NOT_VERIFIED_MESSAGE,
  AUTH_UNAVAILABLE_MESSAGE,
  MFA_REQUIRED_MESSAGE,
  INVALID_TOTP_MESSAGE,
]);

export function mapLoginError(error: string) {
  let message = error.trim();
  try {
    message = decodeURIComponent(message);
  } catch {
    // keep original message
  }

  if (SAFE_AUTH_MESSAGES.has(message)) {
    return message;
  }

  if (looksLikeInternalError(message) || looksLikeJsonParseError(message)) {
    return AUTH_UNAVAILABLE_MESSAGE;
  }

  if (message === "CredentialsSignin" || message === "CallbackRouteError") {
    return INCORRECT_CREDENTIALS_MESSAGE;
  }

  if (message.includes(EMAIL_NOT_VERIFIED_MESSAGE)) {
    return EMAIL_NOT_VERIFIED_MESSAGE;
  }

  return INCORRECT_CREDENTIALS_MESSAGE;
}

export function toUserAuthError(error: unknown): Error {
  if (error instanceof Error) {
    const message = error.message.trim();

    if (
      message === EMAIL_NOT_VERIFIED_MESSAGE ||
      message === INCORRECT_CREDENTIALS_MESSAGE ||
      message === MFA_REQUIRED_MESSAGE ||
      message === INVALID_TOTP_MESSAGE
    ) {
      return error;
    }

    if (looksLikeInternalError(message)) {
      console.error("[auth]", error);
      return new Error(AUTH_UNAVAILABLE_MESSAGE);
    }
  }

  if (isPrismaError(error)) {
    console.error("[auth]", error);
    return new Error(AUTH_UNAVAILABLE_MESSAGE);
  }

  return new Error(INCORRECT_CREDENTIALS_MESSAGE);
}

function isPrismaError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const name = "name" in error ? String(error.name) : "";
  return name.startsWith("PrismaClient");
}
