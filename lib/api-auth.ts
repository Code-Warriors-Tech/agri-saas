import type { UserRole } from "@prisma/client";
import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "./auth";
import { canAccess, type PermissionKey } from "./permissions";
import { isOrganizationActive, organizationSuspendedMessage } from "./organization-access";
import { isSuperAdmin } from "./super-admin";
import { prisma } from "./prisma";

export type AuthUser = {
  id: string;
  email: string | null | undefined;
  name: string | null | undefined;
  image?: string | null;
  role: UserRole;
  organizationId: string | null;
  mfaEnabled: boolean;
  organization?: {
    id: string;
    name: string;
    slug: string;
    plan: string;
    status: string;
  } | null;
};

async function loadUserFromDatabase(userId: string): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organization: {
        select: { id: true, name: true, slug: true, plan: true, status: true },
      },
    },
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    role: user.role,
    organizationId: user.organizationId,
    mfaEnabled: user.mfaEnabled,
    organization: user.organization,
  };
}

async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return null;
  }

  return loadUserFromDatabase(session.user.id);
}

export const MFA_ENROLLMENT_REQUIRED_MESSAGE =
  "Multi-factor authentication is required for super admin accounts. Set it up in Settings before continuing.";

export async function requireAuth(options?: { allowWithoutMfa?: boolean }) {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (
    !isSuperAdmin(user.role) &&
    user.organizationId &&
    user.organization &&
    !isOrganizationActive(user.organization.status)
  ) {
    return {
      user: null,
      error: NextResponse.json({ error: organizationSuspendedMessage() }, { status: 403 }),
    };
  }

  // Super admins must enroll in MFA before using anything beyond the enrollment endpoints.
  if (!options?.allowWithoutMfa && isSuperAdmin(user.role) && !user.mfaEnabled) {
    return {
      user: null,
      error: NextResponse.json({ error: MFA_ENROLLMENT_REQUIRED_MESSAGE }, { status: 403 }),
    };
  }

  return { user, error: null };
}

export async function requirePermission(permission: PermissionKey) {
  const auth = await requireAuth();
  if (auth.error) {
    return auth;
  }

  if (!canAccess(auth.user!.role, permission)) {
    return {
      user: auth.user,
      error: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { user: auth.user, error: null };
}

export async function requireSuperAdmin() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth;
  }

  if (auth.user!.role !== "SUPER_ADMIN") {
    return {
      user: auth.user,
      error: NextResponse.json(
        { error: "Super admin access is required." },
        { status: 403 },
      ),
    };
  }

  return { user: auth.user, error: null };
}

// MFA enrollment endpoints must stay reachable for super admins who have not
// enrolled yet — every other endpoint is gated by the enrollment check above.
export async function requireSuperAdminForMfa() {
  const auth = await requireAuth({ allowWithoutMfa: true });
  if (auth.error) {
    return auth;
  }

  if (!isSuperAdmin(auth.user!.role)) {
    return {
      user: auth.user,
      error: NextResponse.json(
        { error: "Super admin access is required." },
        { status: 403 },
      ),
    };
  }

  return { user: auth.user, error: null };
}
