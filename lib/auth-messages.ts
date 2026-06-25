export const INCORRECT_CREDENTIALS_MESSAGE = "Incorrect credentials";
export const EMAIL_NOT_VERIFIED_MESSAGE = "Please verify your email before signing in.";
export const AUTH_UNAVAILABLE_MESSAGE = "Unable to sign in right now. Please try again later.";

const SAFE_AUTH_MESSAGES = new Set([
  INCORRECT_CREDENTIALS_MESSAGE,
  EMAIL_NOT_VERIFIED_MESSAGE,
  AUTH_UNAVAILABLE_MESSAGE,
]);

function looksLikeInternalError(message: string) {
  return /prisma|invocation|database|connect|ECONNREFUSED|P1001|P1012|P2021/i.test(message);
}

function looksLikeJsonParseError(message: string) {
  return /unexpected token|is not valid json|json\.parse/i.test(message);
}

export function mapLoginError(error: string) {
  const message = error.trim();

  if (SAFE_AUTH_MESSAGES.has(message)) {
    return message;
  }

  if (looksLikeInternalError(message)) {
    return AUTH_UNAVAILABLE_MESSAGE;
  }

  if (looksLikeJsonParseError(message)) {
    return AUTH_UNAVAILABLE_MESSAGE;
  }

  if (message === "CredentialsSignin" || message === "CallbackRouteError") {
    return INCORRECT_CREDENTIALS_MESSAGE;
  }

  return INCORRECT_CREDENTIALS_MESSAGE;
}

export function toUserAuthError(error: unknown): Error {
  if (error instanceof Error) {
    const message = error.message.trim();

    if (message === EMAIL_NOT_VERIFIED_MESSAGE || message === INCORRECT_CREDENTIALS_MESSAGE) {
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
