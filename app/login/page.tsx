import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "../../components/AuthLayout";
import { LoginForm } from "../../components/LoginForm";
import { hasGoogleOAuth } from "../../lib/oauth-config";

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage farms, crops, inventory, and your team."
      footer={
        <p className="auth-switch">
          New to AgriSaaS? <Link href="/signup">Create an account</Link>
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
        <LoginForm showGoogleOAuth={hasGoogleOAuth} />
      </Suspense>
    </AuthLayout>
  );
}
