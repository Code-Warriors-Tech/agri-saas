"use client";

import { PASSWORD_MIN_LENGTH } from "../lib/password-policy";

type PasswordStrengthProps = {
  password: string;
};

function scorePassword(password: string) {
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export function PasswordStrength({ password }: PasswordStrengthProps) {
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
      <span className="password-strength-label">{labels[level]}</span>
    </div>
  );
}
