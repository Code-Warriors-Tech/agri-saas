"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FiMail } from "react-icons/fi";
import { useAuth } from "./AuthProvider";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { PasswordInput } from "./PasswordInput";
import { mapLoginError } from "../lib/auth-messages";

export function LoginForm({ showGoogleOAuth = false }: { showGoogleOAuth?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordReset = searchParams.get("reset") === "success";
  const { login } = useAuth();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (!email.trim() || !password.trim()) {
      setError("Enter your email and password.");
      setIsSubmitting(false);
      return;
    }

    try {
      await login({ email, password });
      router.replace("/dashboard");
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : "Unable to sign in.";
      setError(mapLoginError(message));
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {passwordReset ? (
        <AuthAlert variant="success">Your password was updated. Sign in with your new password.</AuthAlert>
      ) : null}
      {showGoogleOAuth ? (
        <div className="auth-social">
          <GoogleSignInButton />
          <div className="auth-divider" role="presentation">
            <span>or sign in with email</span>
          </div>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField label="Email address" htmlFor="login-email" icon={<FiMail aria-hidden="true" />} required>
          <input
            id="login-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@farm.com"
            required
            aria-invalid={Boolean(error)}
          />
        </AuthField>

        <AuthField label="Password" htmlFor="login-password" required unwrapped>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            aria-invalid={Boolean(error)}
          />
        </AuthField>

        <div className="auth-options">
          <label className="auth-check">
            <input type="checkbox" name="remember" />
            Remember me
          </label>
          <Link href="/forgot-password">Forgot password?</Link>
        </div>

        {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

        <Button className="auth-submit" variant="primary" type="submit" disabled={isSubmitting} fullWidth>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </>
  );
}
