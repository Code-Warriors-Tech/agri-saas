import { DefaultSession, DefaultUser } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";
import type { WorkforceRole } from "../lib/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: WorkforceRole;
      organizationId: string | null;
      organization?: {
        id: string;
        name: string;
        slug: string;
        plan: string;
      } | null;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: WorkforceRole;
    organizationId: string | null;
    organization?: {
      id: string;
      name: string;
      slug: string;
      plan: string;
    } | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    role: WorkforceRole;
    organizationId: string | null;
    organization?: {
      id: string;
      name: string;
      slug: string;
      plan: string;
    } | null;
  }
}
