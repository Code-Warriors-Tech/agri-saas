import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "../../components/AuthLayout";
import { ResetPasswordForm } from "../../components/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Enter a strong password for your AgriSaaS account."
      footer={
        <p className="auth-switch">
          Back to <Link href="/login">sign in</Link>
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
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
