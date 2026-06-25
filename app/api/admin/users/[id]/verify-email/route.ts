import { NextResponse } from "next/server";
import { logSuperAdminAction } from "../../../../../../lib/admin-audit";
import { requireSuperAdmin } from "../../../../../../lib/api-auth";
import { formatRole } from "../../../../../../lib/permissions";
import { prisma } from "../../../../../../lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) {
      return auth.error;
    }

    const { id } = await context.params;

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (existing.emailVerified) {
      return NextResponse.json({
        success: true,
        message: "Email is already verified.",
      });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { emailVerified: new Date() },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        role: true,
      },
    });

    await logSuperAdminAction({
      superAdminId: auth.user!.id,
      title: "Email verified",
      message: `Manually verified email for ${updated.email}.`,
      metadata: { userId: updated.id },
    });

    return NextResponse.json({
      user: { ...updated, roleLabel: formatRole(updated.role) },
      message: `Verified ${updated.email}.`,
    });
  } catch (error) {
    console.error("[admin users verify-email]", error);
    return NextResponse.json({ error: "Unable to verify email." }, { status: 500 });
  }
}
