import { DefaultSession, DefaultUser } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";
import type { AppRole } from "../lib/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
      organizationId: string | null;
      mfaEnabled: boolean;
      mfaSetupRequired: boolean;
      organization?: {
        id: string;
        name: string;
        slug: string;
        plan: string;
        status: string;
      } | null;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: AppRole;
    organizationId: string | null;
    mfaEnabled?: boolean;
    organization?: {
      id: string;
      name: string;
      slug: string;
      plan: string;
      status: string;
    } | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    role: AppRole;
    organizationId: string | null;
    mfaEnabled: boolean;
    mfaSetupRequired: boolean;
    organization?: {
      id: string;
      name: string;
      slug: string;
      plan: string;
      status: string;
    } | null;
  }
}
