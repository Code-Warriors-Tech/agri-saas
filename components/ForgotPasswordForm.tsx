"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { FiMail } from "react-icons/fi";
import { readApiResponse, toUserFetchError } from "../lib/api-response";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await readApiResponse<{ message?: string; error?: string }>(
        response,
        "Unable to send reset email.",
      );

      setMessage(data.message ?? "If an account exists for that email, we sent a password reset link.");
      setEmail("");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, "Unable to send reset email. Please try again later."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthField label="Email address" htmlFor="forgot-email" icon={<FiMail aria-hidden="true" />} required>
        <input
          id="forgot-email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@farm.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </AuthField>

      {message ? <AuthAlert variant="success">{message}</AuthAlert> : null}
      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

      <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
        {isSubmitting ? "Sending link…" : "Send reset link"}
      </Button>

      <p className="form-hint">
        The link expires in 1 hour. Didn&apos;t get it? Check spam or <Link href="/login">try signing in</Link>.
      </p>
    </form>
  );
}
