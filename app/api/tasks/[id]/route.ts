import { NextResponse } from "next/server";
import { requirePermission } from "../../../../lib/api-auth";
import { prisma } from "../../../../lib/prisma";
import { farmIdsForUser } from "../../../../lib/scope";

type RouteContext = { params: { id: string } };

async function getTaskForUser(id: string, user: { id: string; organizationId: string | null }) {
  const farmIds = await farmIdsForUser(prisma, user);
  return prisma.task.findFirst({
    where: {
      id,
      OR: [
        { farmId: { in: farmIds } },
        { assignedToId: user.id },
        { createdById: user.id },
      ],
    },
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canDeleteTasks");
    if (auth.error) {
      return auth.error;
    }

    const existing = await getTaskForUser(params.id, auth.user!);
    if (!existing) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    await prisma.task.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Task removed." });
  } catch (error) {
    console.error("[tasks DELETE]", error);
    return NextResponse.json({ error: "Unable to delete task." }, { status: 500 });
  }
}
