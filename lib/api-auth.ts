import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "./auth";
import { canAccess, type PermissionKey } from "./permissions";

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return null;
  }
  return session.user;
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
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
