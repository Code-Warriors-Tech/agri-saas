"use client";

import { PASSWORD_MIN_LENGTH } from "../lib/password-policy";
import { useLanguage } from "./LanguageSelector";

type PasswordStrengthProps = {
  password: string;
};

const STRENGTH_KEYS = [
  "auth.passwordStrength.tooWeak",
  "auth.passwordStrength.weak",
  "auth.passwordStrength.fair",
  "auth.passwordStrength.good",
  "auth.passwordStrength.strong",
] as const;

function scorePassword(password: string) {
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const { t } = useLanguage();

  if (!password) {
    return null;
  }

  const score = scorePassword(password);
  const level = Math.min(Math.max(score - 1, 0), 4);

  return (
    <div className="password-strength" aria-live="polite">
      <div className="password-strength-bars" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <span key={index} className={index < level ? "active" : ""} data-level={level} />
        ))}
      </div>
      <span className="password-strength-label">{t(STRENGTH_KEYS[level])}</span>
    </div>
  );
}
