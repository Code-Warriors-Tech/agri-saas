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
    organization: user.organization,
  };
}

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return null;
  }

  return loadUserFromDatabase(session.user.id);
}

export async function requireAuth() {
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
