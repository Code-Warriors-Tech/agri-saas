"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FiBriefcase, FiLock, FiMail, FiUser } from "react-icons/fi";
import { useAuth } from "./AuthProvider";
import { Button } from "./Button";
import { GoogleSignInButton } from "./GoogleSignInButton";

type InvitePreview = {
  email: string;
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
  const [lockedEmail, setLockedEmail] = useState("");

  useEffect(() => {
    if (!inviteToken) {
      setInviteLoading(false);
      return;
    }

    fetch(`/api/invitations/${encodeURIComponent(inviteToken)}`)
      .then((res) => res.json())
      .then((data: InvitePreview & { error?: string }) => {
        if (data.error || !data.email) {
          setError(data.error ?? "Invalid invitation link.");
          return;
        }
        setInvitePreview(data);
        setLockedEmail(data.email);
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
    const email = String(formData.get("email") ?? lockedEmail);
    const password = String(formData.get("password") ?? "");

    if (!name.trim() || !email.trim() || password.length < 6) {
      setError("Complete all fields and use a password with at least 6 characters.");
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
            Join <em>{invitePreview.organizationName}</em> as {invitePreview.roleLabel}. Use{" "}
            <strong>{invitePreview.email}</strong> when creating your account.
          </p>
        </div>
      ) : null}

      {showGoogleOAuth && !inviteToken ? (
        <>
          <GoogleSignInButton label="Sign up with Google" />
          <div className="auth-divider" role="presentation">
            or register with email
          </div>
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
                  placeholder="Your farm or company"
                  required
                />
              </span>
            </label>
          ) : null}
        </div>

        <label>
          Email address
          <span className="auth-input">
            <FiMail aria-hidden="true" />
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@farm.com"
              defaultValue={lockedEmail}
              readOnly={!!lockedEmail}
              required
            />
          </span>
        </label>

        <label>
          Password
          <span className="auth-input">
            <FiLock aria-hidden="true" />
            <input type="password" name="password" autoComplete="new-password" placeholder="Create password" required />
          </span>
        </label>

        <label className="auth-check auth-terms">
          <input type="checkbox" name="terms" required />
          I agree to receive account and workspace updates.
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <Button className="auth-submit" variant="primary" type="submit" disabled={isSubmitting} fullWidth>
          {isSubmitting ? "Creating account..." : inviteToken ? "Join workspace" : "Create account"}
        </Button>
      </form>
    </>
  );
}
