"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FiBriefcase, FiMail, FiUser } from "react-icons/fi";
import { validatePassword } from "../lib/password-policy";
import { parseJsonResponse, toUserFetchError } from "../lib/api-response";
import { useAuth } from "./AuthProvider";
import { AuthAlert } from "./AuthAlert";
import { AuthField } from "./AuthField";
import { Button } from "./Button";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";

type InvitePreview = {
  maskedEmail: string;
  roleLabel: string;
  organizationName: string;
};

export function SignupForm({ showGoogleOAuth = false }: { showGoogleOAuth?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const { signup } = useAuth();
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [inviteLoading, setInviteLoading] = useState(!!inviteToken);
  const [verificationSent, setVerificationSent] = useState(false);

  useEffect(() => {
    if (!inviteToken) {
      setInviteLoading(false);
      return;
    }

    fetch(`/api/invitations/${encodeURIComponent(inviteToken)}`)
      .then((res) => parseJsonResponse<InvitePreview & { error?: string }>(res))
      .then((data) => {
        if (data.error || !data.maskedEmail) {
          setError(data.error ?? "Invalid invitation link.");
          return;
        }
        setInvitePreview(data);
      })
      .catch(() => setError("Unable to load invitation. Please try again later."))
      .finally(() => setInviteLoading(false));
  }, [inviteToken]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "");
    const organizationName = String(formData.get("organization") ?? "");
    const email = String(formData.get("email") ?? "");

    const passwordError = validatePassword(password);
    if (!name.trim() || !email.trim() || passwordError) {
      setError(passwordError ?? "Complete all required fields.");
      setIsSubmitting(false);
      return;
    }

    if (!inviteToken && !organizationName.trim()) {
      setError("Organization name is required.");
      setIsSubmitting(false);
      return;
    }

    try {
      const result = await signup({
        name,
        organizationName: inviteToken ? undefined : organizationName,
        email,
        password,
        inviteToken: inviteToken ?? undefined,
      });

      if (result.requiresVerification) {
        setVerificationSent(true);
        setIsSubmitting(false);
        return;
      }

      router.replace("/dashboard");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError, "Unable to create account. Please try again later."));
      setIsSubmitting(false);
    }
  }

  if (inviteLoading) {
    return (
      <div className="auth-status" role="status">
        <span className="auth-spinner" aria-hidden="true" />
        Loading invitation…
      </div>
    );
  }

  if (verificationSent) {
    return (
      <>
        <AuthAlert variant="success" title="Check your email">
          We sent a verification link. Confirm your email, then sign in to access your workspace.
        </AuthAlert>
        <Button className="auth-submit" variant="primary" href="/login" fullWidth>
          Go to sign in
        </Button>
      </>
    );
  }

  return (
    <>
      {invitePreview ? (
        <AuthAlert variant="info" title="Team invitation">
          Join <strong>{invitePreview.organizationName}</strong> as {invitePreview.roleLabel}. Sign up with the
          invited email ({invitePreview.maskedEmail}).
        </AuthAlert>
      ) : null}

      {showGoogleOAuth && !inviteToken ? (
        <div className="auth-social">
          <GoogleSignInButton label="Sign up with Google" />
          <div className="auth-divider" role="presentation">
            <span>or sign up with email</span>
          </div>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form-grid">
          <AuthField label="Full name" htmlFor="signup-name" icon={<FiUser aria-hidden="true" />} required>
            <input id="signup-name" type="text" name="name" autoComplete="name" placeholder="Your name" required />
          </AuthField>

          {!inviteToken ? (
            <AuthField
              label="Organization"
              htmlFor="signup-org"
              icon={<FiBriefcase aria-hidden="true" />}
              hint="Farm, cooperative, or company name"
              required
            >
              <input
                id="signup-org"
                type="text"
                name="organization"
                autoComplete="organization"
                placeholder="Farm or company name"
                required
              />
            </AuthField>
          ) : null}

          <AuthField label="Email address" htmlFor="signup-email" icon={<FiMail aria-hidden="true" />} required>
            <input
              id="signup-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@farm.com"
              required
            />
          </AuthField>

          <div className="auth-form-grid-span">
            <AuthField
              label="Password"
              htmlFor="signup-password"
              hint="At least 12 characters with upper, lower, and number"
              required
              unwrapped
            >
              <PasswordInput
                id="signup-password"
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
          </div>
        </div>

        <label className="auth-check auth-terms">
          <input type="checkbox" name="terms" required />
          <span>I agree to receive account and workspace updates.</span>
        </label>

        {error ? (
          <AuthAlert variant="error" title="Could not create account">
            {error}
          </AuthAlert>
        ) : null}

        <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : inviteToken ? "Join workspace" : "Create account"}
        </Button>
      </form>
    </>
  );
}
