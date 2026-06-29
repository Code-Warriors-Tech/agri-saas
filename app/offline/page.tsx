import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ maxWidth: 420, textAlign: "center" }}>
        <h1 style={{ marginBottom: 12 }}>You&apos;re offline</h1>
        <p style={{ marginBottom: 24, color: "var(--text-muted, #64748b)" }}>
          AgriSaaS needs an internet connection to load your farm data. Check your
          connection and try again.
        </p>
        <Link href="/dashboard" className="button primary">
          Retry
        </Link>
      </div>
    </div>
  );
}
