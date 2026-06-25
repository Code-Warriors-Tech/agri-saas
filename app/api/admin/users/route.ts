import { NextResponse } from "next/server";
import { requireSuperAdmin } from "../../../../lib/api-auth";
import { formatRole } from "../../../../lib/permissions";
import { prisma } from "../../../../lib/prisma";

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();

    const users = await prisma.user.findMany({
      where: {
        role: { not: "SUPER_ADMIN" },
        ...(query
          ? {
              OR: [
                { email: { contains: query, mode: "insensitive" } },
                { name: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
        emailVerified: true,
        createdAt: true,
        organization: { select: { id: true, name: true, plan: true, status: true } },
      },
    });

    return NextResponse.json({
      users: users.map((user) => ({
        ...user,
        roleLabel: formatRole(user.role),
      })),
    });
  } catch (error) {
    console.error("[admin users GET]", error);
    return NextResponse.json({ error: "Unable to fetch users." }, { status: 500 });
  }
}
