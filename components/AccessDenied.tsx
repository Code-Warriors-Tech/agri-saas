import Link from "next/link";
import { formatRole } from "../lib/permissions";

type AccessDeniedProps = {
  role?: string | null;
  message?: string;
};

export function AccessDenied({
  role,
  message = "Your role does not include access to this section.",
}: AccessDeniedProps) {
  return (
    <section className="section access-denied">
      <h2>Access restricted</h2>
      <p>{message}</p>
      {role ? (
        <p className="access-denied-role">
          Signed in as <strong>{formatRole(role)}</strong>. Contact your workspace administrator if you need
          additional permissions.
        </p>
      ) : null}
      <Link className="quick-action-btn" href="/dashboard">
        Back to dashboard
      </Link>
    </section>
  );
}
