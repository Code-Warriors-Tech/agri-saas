"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import { readApiResponse, toUserFetchError } from "../../lib/api-response";
import { AuthLayout } from "../../components/AuthLayout";
import { Button } from "../../components/Button";

export default function VerifyEmailClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email…");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await readApiResponse<{ message?: string; error?: string }>(
          res,
          "Verification failed.",
        );
        setStatus("success");
        setMessage(data.message ?? "Email verified successfully.");
      })
      .catch((error: unknown) => {
        setStatus("error");
        setMessage(toUserFetchError(error, "Verification failed. Please request a new link."));
      });
  }, [token]);

  return (
    <AuthLayout
      title="Email verification"
      subtitle={
        status === "loading"
          ? "Hang tight while we confirm your email address."
          : status === "success"
            ? "You're all set to sign in."
            : "We couldn't verify this link."
      }
      footer={
        <p className="auth-switch">
          Need a new link? <Link href="/signup">Sign up again</Link>
        </p>
      }
    >
      <div className={`auth-verify-state auth-verify-${status}`} role="status">
        {status === "loading" ? <span className="auth-spinner" aria-hidden="true" /> : null}
        {status === "success" ? <FiCheckCircle aria-hidden="true" /> : null}
        {status === "error" ? <FiAlertCircle aria-hidden="true" /> : null}
        <p>{message}</p>
      </div>

      {status !== "loading" ? (
        <Button className="auth-submit" variant="primary" href="/login" fullWidth>
          Continue to sign in
        </Button>
      ) : null}
    </AuthLayout>
  );
}
