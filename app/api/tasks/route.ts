import { NextResponse } from "next/server";
import { NotificationType, TaskPriority, TaskStatus } from "@prisma/client";
import { requireAuth, requirePermission } from "../../../lib/api-auth";
import { createInAppNotification } from "../../../lib/create-notification";
import { mapTaskRow } from "../../../lib/mappers";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  try {
    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { farmId: { in: farmIds } },
          { assignedToId: auth.user!.id },
          { createdById: auth.user!.id },
        ],
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
      include: { assignedTo: { select: { name: true } } },
    });

    return NextResponse.json({ tasks: tasks.map(mapTaskRow) });
  } catch (error) {
    console.error("[tasks GET]", error);
    return NextResponse.json({ error: "Unable to fetch tasks." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requirePermission("canManageTasks");
  if (auth.error) {
    return auth.error;
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      priority?: string;
      dueDate?: string;
      farmId?: string;
    };

    const title = body.title?.trim();
    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const farmId = body.farmId?.trim();
    if (farmId && !farmIds.includes(farmId)) {
      return NextResponse.json({ error: "Farm not found." }, { status: 404 });
    }

    const priority =
      body.priority && body.priority in TaskPriority
        ? (body.priority as TaskPriority)
        : TaskPriority.MEDIUM;

    const task = await prisma.task.create({
      data: {
        title,
        description: body.description?.trim() || null,
        priority,
        status: TaskStatus.PENDING,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        farmId: farmId || farmIds[0] || null,
        createdById: auth.user!.id,
        assignedToId: auth.user!.id,
      },
      include: { assignedTo: { select: { name: true } } },
    });

    if (task.assignedToId) {
      const dueLabel = task.dueDate
        ? task.dueDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
        : "No due date";

      await createInAppNotification({
        userId: task.assignedToId,
        title: "New task assigned",
        message: `${title} — due ${dueLabel}.`,
        type: NotificationType.TASK,
        priority: priority === TaskPriority.URGENT ? "urgent" : priority === TaskPriority.HIGH ? "high" : "normal",
        actionUrl: "/tasks",
        metadata: { taskId: task.id },
      });
    }

    return NextResponse.json({ task: mapTaskRow(task) }, { status: 201 });
  } catch (error) {
    console.error("[tasks POST]", error);
    return NextResponse.json({ error: "Unable to create task." }, { status: 500 });
  }
}
