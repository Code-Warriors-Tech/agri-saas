export const PASSWORD_RESET_IDENTIFIER_PREFIX = "password-reset:";
export const PASSWORD_RESET_EXPIRY_MS = 60 * 60 * 1000;

export function passwordResetIdentifier(email: string) {
  return `${PASSWORD_RESET_IDENTIFIER_PREFIX}${email.trim().toLowerCase()}`;
}

export function isPasswordResetIdentifier(identifier: string) {
  return identifier.startsWith(PASSWORD_RESET_IDENTIFIER_PREFIX);
}

export function emailFromPasswordResetIdentifier(identifier: string) {
  return identifier.slice(PASSWORD_RESET_IDENTIFIER_PREFIX.length);
}
