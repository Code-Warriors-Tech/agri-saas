import Link from "next/link";
import { AuthBrand } from "../../components/AuthBrand";
import { LoginForm } from "../../components/LoginForm";
import { hasGoogleOAuth } from "../../lib/auth";

export default function LoginPage() {
  return (
    <section className="auth-card" aria-labelledby="login-title">
      <AuthBrand />

      <div className="auth-heading">
        <h1 id="login-title">Sign in</h1>
        <p>Access farms, crops, inventory, analytics, and team workflows from one place.</p>
      </div>

      <LoginForm showGoogleOAuth={hasGoogleOAuth} />

      <p className="auth-switch">
        New to AgriSaaS? <Link href="/signup">Create an account</Link>
      </p>
    </section>
  );
}
