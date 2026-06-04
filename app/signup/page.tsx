import Link from "next/link";
import { Suspense } from "react";
import { AuthBrand } from "../../components/AuthBrand";
import { SignupForm } from "../../components/SignupForm";
import { hasGoogleOAuth } from "../../lib/auth";

export default function SignupPage() {
  return (
    <section className="auth-card auth-card-wide" aria-labelledby="signup-title">
      <AuthBrand />

      <div className="auth-heading">
        <h1 id="signup-title">Create account</h1>
        <p>Start your onboarding or join a workspace you were invited to.</p>
      </div>

      <Suspense fallback={<p className="form-hint">Loading…</p>}>
        <SignupForm showGoogleOAuth={hasGoogleOAuth} />
      </Suspense>

      <p className="auth-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </section>
  );
}
