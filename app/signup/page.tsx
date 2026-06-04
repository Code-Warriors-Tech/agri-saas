import Link from "next/link";
import { AuthBrand } from "../../components/AuthBrand";
import { SignupForm } from "../../components/SignupForm";
import { hasGoogleOAuth } from "../../lib/auth";

export default function SignupPage() {
  return (
    <section className="auth-card auth-card-wide" aria-labelledby="signup-title">
      <AuthBrand />

      <div className="auth-heading">
        <h1 id="signup-title">Create account</h1>
        <p>Start your onboarding: create a farm profile, add fields, and configure inventory.</p>
      </div>

      <SignupForm showGoogleOAuth={hasGoogleOAuth} />

      <p className="auth-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </section>
  );
}
