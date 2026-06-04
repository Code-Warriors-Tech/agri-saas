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

      <div className="demo-roles">
        <h3>Role-based demo accounts</h3>
        <ul>
          <li>
            <strong>Administrator</strong> — admin@greenplateau.ng
          </li>
          <li>
            <strong>Farm Manager</strong> — amina@greenplateau.ng
          </li>
          <li>
            <strong>Staff</strong> — ibrahim@greenplateau.ng
          </li>
          <li>
            <strong>Viewer</strong> — fatima@greenplateau.ng
          </li>
        </ul>
        <p>Password for all: password123</p>
      </div>

      <p className="auth-switch">
        New to AgriSaaS? <Link href="/signup">Create an account</Link>
      </p>
    </section>
  );
}
