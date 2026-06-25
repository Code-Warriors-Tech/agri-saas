"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";
import { validatePassword } from "../lib/password-policy";
import { parseJsonResponse, readApiResponse, toUserFetchError } from "../lib/api-response";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "invalid">("loading");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setStatus("invalid");
      setError("Missing reset token.");
      return;
    }

    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await parseJsonResponse<{ error?: string }>(res);
          throw new Error(data.error ?? "Invalid or expired reset link.");
        }
        setStatus("ready");
      })
      .catch((caughtError: unknown) => {
        setStatus("invalid");
        setError(toUserFetchError(caughtError, "Invalid or expired reset link."));
      });
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      await readApiResponse<{ message?: string; error?: string }>(
        response,
        "Unable to reset password.",
      );

      router.replace("/login?reset=success");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, "Unable to reset password. Please try again later."));
      setIsSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="auth-status" role="status">
        <span className="auth-spinner" aria-hidden="true" />
        Validating reset link…
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <>
        <AuthAlert variant="error">{error || "Invalid or expired reset link."}</AuthAlert>
        <Button className="auth-submit" variant="primary" href="/forgot-password" fullWidth>
          Request a new link
        </Button>
      </>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthField label="New password" htmlFor="reset-password" required unwrapped>
        <PasswordInput
          id="reset-password"
          name="password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          required
          minLength={12}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </AuthField>
      <PasswordStrength password={password} />

      <AuthField label="Confirm password" htmlFor="reset-password-confirm" required unwrapped>
        <PasswordInput
          id="reset-password-confirm"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
          minLength={12}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </AuthField>

      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

      <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
        {isSubmitting ? "Updating password…" : "Update password"}
      </Button>
    </form>
  );
}
