"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "./Button";

export function GoogleSignInButton({ label = "Continue with Google" }: { label?: string }) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleGoogleSignIn() {
    setIsLoading(true);
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setIsLoading(false);
    }
  }

  return (
    <Button
      className="btn-google"
      type="button"
      variant="secondary"
      fullWidth
      disabled={isLoading}
      onClick={handleGoogleSignIn}
    >
      <span className="btn-google-icon" aria-hidden="true">
        G
      </span>
      {isLoading ? "Connecting..." : label}
    </Button>
  );
}
