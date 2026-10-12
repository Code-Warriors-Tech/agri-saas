"use client";

import { SessionProvider, useSession, signIn, signOut } from "next-auth/react";
import type { AppRole } from "../lib/roles";
import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";

import { mapLoginError, INCORRECT_CREDENTIALS_MESSAGE } from "../lib/auth-messages";
import { readApiResponse } from "../lib/api-response";

export { useSession, signIn, signOut } from "next-auth/react";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  return (
    <SessionProvider>
      <AuthContextProvider>{children}</AuthContextProvider>
    </SessionProvider>
  );
}

export interface AuthUser {
  name: string | null;
  email: string | null;
  image?: string | null;
  id?: string;
  role?: AppRole;
  organizationId?: string | null;
  mfaEnabled?: boolean;
  mfaSetupRequired?: boolean;
  organization?: {
    id: string;
    name: string;
    slug: string;
    plan: string;
    status: string;
  } | null;
}

type AuthContextValue = {
  user: AuthUser | null;
  isReady: boolean;
  isAuthenticated: boolean;
  login: (input: { email: string; password: string; totpCode?: string }) => Promise<void>;
  signup: (input: {
    name: string;
    organizationName?: string;
    email: string;
    password: string;
    inviteToken?: string;
  }) => Promise<{ requiresVerification: boolean }>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthContext.Provider");
  }
  return context;
}

export function AuthContextProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      setUser({
        name: session.user.name ?? null,
        email: session.user.email ?? null,
        image: session.user.image ?? null,
        id: session.user.id,
        role: session.user.role,
        organizationId: session.user.organizationId,
        mfaEnabled: session.user.mfaEnabled,
        mfaSetupRequired: session.user.mfaSetupRequired,
        organization: session.user.organization ?? null,
      });
    } else if (status === "unauthenticated") {
      setUser(null);
    }
    if (status !== "loading") {
      setIsReady(true);
    }
  }, [session, status]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isReady,
      isAuthenticated: !!user,
      login: async ({
        email,
        password,
        totpCode,
      }: {
        email: string;
        password: string;
        totpCode?: string;
      }) => {
        const result = await signIn("credentials", {
          email,
          password,
          ...(totpCode ? { totpCode } : {}),
          redirect: false,
        });
        if (result?.error) {
          throw new Error(mapLoginError(result.error));
        }
        if (result?.ok === false) {
          throw new Error(INCORRECT_CREDENTIALS_MESSAGE);
        }
      },
      signup: async ({
        name,
        organizationName,
        email,
        password,
        inviteToken,
      }) => {
        const response = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            organization: organizationName,
            email,
            password,
            inviteToken,
          }),
        });
        const data = await readApiResponse<{ error?: string; requiresVerification?: boolean }>(
          response,
          "Signup failed",
        );

        if (data.requiresVerification) {
          return { requiresVerification: true };
        }

        const result = await signIn("credentials", { email, password, redirect: false });
        if (result?.error) {
          throw new Error(mapLoginError(result.error));
        }
        return { requiresVerification: false };
      },
      logout: () => signOut({ redirect: false }),
    }),
    [user, isReady]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
