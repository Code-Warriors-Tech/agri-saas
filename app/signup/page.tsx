import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "../../components/AuthLayout";
import { SignupForm } from "../../components/SignupForm";
import { hasGoogleOAuth } from "../../lib/oauth-config";

export default function SignupPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start onboarding or join a workspace you were invited to."
      wide
      footer={
        <p className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      }
    >
      <Suspense
        fallback={
          <div className="auth-status" role="status">
            <span className="auth-spinner" aria-hidden="true" />
            Loading…
          </div>
        }
      >
        <SignupForm showGoogleOAuth={hasGoogleOAuth} />
      </Suspense>
    </AuthLayout>
  );
}
