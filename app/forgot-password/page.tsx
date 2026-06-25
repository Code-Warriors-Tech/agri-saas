import Link from "next/link";
import { AuthLayout } from "../../components/AuthLayout";
import { ForgotPasswordForm } from "../../components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we'll send a link to choose a new password."
      footer={
        <p className="auth-switch">
          Remembered your password? <Link href="/login">Back to sign in</Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
