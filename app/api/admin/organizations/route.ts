import { NextResponse } from "next/server";
import { requireSuperAdmin } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();

    const organizations = await prisma.organization.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { slug: { contains: query, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { users: true, farms: true } },
      },
    });

    return NextResponse.json({ organizations });
  } catch (error) {
    console.error("[admin organizations GET]", error);
    return NextResponse.json({ error: "Unable to fetch organizations." }, { status: 500 });
  }
}
