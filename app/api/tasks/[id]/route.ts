import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../../lib/api-auth";
import { mapTaskRow } from "../../../../lib/mappers";
import { canAccess } from "../../../../lib/permissions";
import { prisma } from "../../../../lib/prisma";
import { farmIdsForUser } from "../../../../lib/scope";

type RouteContext = { params: { id: string } };

const OPEN_TASK_STATUSES = new Set<TaskStatus>([
  TaskStatus.PENDING,
  TaskStatus.ASSIGNED,
  TaskStatus.IN_PROGRESS,
]);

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
    include: { assignedTo: { select: { name: true } } },
  });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return auth.error;
    }

    const body = (await request.json()) as { status?: string };
    const nextStatus = body.status?.trim().toUpperCase();

    if (nextStatus !== TaskStatus.COMPLETED) {
      return NextResponse.json({ error: "Only completing tasks is supported." }, { status: 400 });
    }

    const existing = await getTaskForUser(params.id, auth.user!);
    if (!existing) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    if (!OPEN_TASK_STATUSES.has(existing.status)) {
      return NextResponse.json({ error: "This task is already closed." }, { status: 400 });
    }

    const user = auth.user!;
    const canManage = canAccess(user.role, "canManageTasks");
    const canCompleteOwn =
      canAccess(user.role, "canCompleteAssignedTasks") && existing.assignedToId === user.id;

    if (!canManage && !canCompleteOwn) {
      return NextResponse.json(
        { error: "You can only mark tasks assigned to you as done." },
        { status: 403 },
      );
    }

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: {
        status: TaskStatus.COMPLETED,
        completedDate: new Date(),
      },
      include: { assignedTo: { select: { name: true } } },
    });

    return NextResponse.json({
      task: mapTaskRow(task),
      message: "Task marked as done.",
    });
  } catch (error) {
    console.error("[tasks PATCH]", error);
    return NextResponse.json({ error: "Unable to update task." }, { status: 500 });
  }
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
