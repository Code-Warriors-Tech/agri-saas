import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAuth } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { validatePassword } from "../../../../lib/security";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const rateLimited = enforceRateLimit(
      request,
      `settings-password:${auth.user!.id}`,
      5,
      60 * 60 * 1000,
    );
    if (rateLimited) {
      return rateLimited;
    }

    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = body.currentPassword ?? "";
    const newPassword = body.newPassword ?? "";

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 },
      );
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.user!.id },
      select: { id: true, password: true },
    });

    if (!user?.password) {
      return NextResponse.json(
        { error: "This account cannot change its password here." },
        { status: 400 },
      );
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    if (await bcrypt.compare(newPassword, user.password)) {
      return NextResponse.json(
        { error: "Choose a password that is different from your current password." },
        { status: 400 },
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    return NextResponse.json({ success: true, message: "Password updated successfully." });
  } catch (error) {
    console.error("[settings password]", error);
    return NextResponse.json({ error: "Unable to update password." }, { status: 500 });
  }
}
