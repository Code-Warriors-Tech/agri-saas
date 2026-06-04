"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FiBriefcase, FiLock, FiMail, FiUser } from "react-icons/fi";
import { validatePassword } from "../lib/password-policy";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { GoogleSignInButton } from "./GoogleSignInButton";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [inviteLoading, setInviteLoading] = useState(!!inviteToken);

  useEffect(() => {
    if (!inviteToken) {
      setInviteLoading(false);
      return;
    }

    fetch(`/api/invitations/${encodeURIComponent(inviteToken)}`)
      .then((res) => res.json())
      .then((data: InvitePreview & { error?: string }) => {
        if (data.error || !data.maskedEmail) {
          setError(data.error ?? "Invalid invitation link.");
          return;
        }
        setInvitePreview(data);
      })
      .catch(() => setError("Unable to load invitation."))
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
    const password = String(formData.get("password") ?? "");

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
      await signup({
        name,
        organizationName: inviteToken ? undefined : organizationName,
        email,
        password,
        inviteToken: inviteToken ?? undefined,
      });
      router.replace("/dashboard");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to create account.");
      setIsSubmitting(false);
    }
  }

  if (inviteLoading) {
    return <p className="form-hint">Loading invitation…</p>;
  }

  return (
    <>
      {invitePreview ? (
        <div className="invite-accept-banner">
          <strong>Team invitation</strong>
          <p>
            Join <em>{invitePreview.organizationName}</em> as {invitePreview.roleLabel}. Sign up with
            the invited email ({invitePreview.maskedEmail}).
          </p>
        </div>
      ) : null}

      {showGoogleOAuth && !inviteToken ? (
        <>
          <GoogleSignInButton />
          <p className="auth-divider">or sign up with email</p>
        </>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form-grid">
          <label>
            Full name
            <span className="auth-input">
              <FiUser aria-hidden="true" />
              <input type="text" name="name" autoComplete="name" placeholder="Your name" required />
            </span>
          </label>

          {!inviteToken ? (
            <label>
              Organization
              <span className="auth-input">
                <FiBriefcase aria-hidden="true" />
                <input
                  type="text"
                  name="organization"
                  autoComplete="organization"
                  placeholder="Farm or company name"
                  required
                />
              </span>
            </label>
          ) : null}

          <label>
            Email address
            <span className="auth-input">
              <FiMail aria-hidden="true" />
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@farm.com"
                required
              />
            </span>
          </label>

          <label>
            Password
            <span className="auth-input">
              <FiLock aria-hidden="true" />
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                placeholder="Min. 12 chars, upper, lower, number"
                required
                minLength={12}
              />
            </span>
          </label>
        </div>

        <label className="auth-check auth-terms">
          <input type="checkbox" name="terms" required />
          I agree to receive account and workspace updates.
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <Button className="auth-submit" variant="primary" type="submit" fullWidth disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : inviteToken ? "Join workspace" : "Create account"}
        </Button>
      </form>
    </>
  );
}
