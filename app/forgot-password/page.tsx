import Link from "next/link";
import { FiMail } from "react-icons/fi";
import { AuthBrand } from "../../components/AuthBrand";
import { Button } from "../../components/Button";

export default function ForgotPasswordPage() {
  return (
    <section className="auth-card" aria-labelledby="forgot-title">
      <AuthBrand />

      <div className="auth-heading">
        <h1 id="forgot-title">Reset password</h1>
        <p>Enter your account email and we will send instructions to recover access.</p>
      </div>

      <p className="form-hint">Password reset by email is not enabled yet. Contact your workspace administrator.</p>

      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <label>
          Email address
          <span className="auth-input">
            <FiMail aria-hidden="true" />
            <input type="email" name="email" autoComplete="email" placeholder="you@farm.com" required />
          </span>
        </label>

        <Button className="auth-submit" variant="primary" type="submit" fullWidth>
          Send reset link
        </Button>
      </form>

      <p className="auth-switch">
        Remembered your password? <Link href="/login">Back to sign in</Link>
      </p>
    </section>
  );
}
