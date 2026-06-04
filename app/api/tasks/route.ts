import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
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
    console.error("[tasks]", error);
    return NextResponse.json({ error: "Unable to fetch tasks." }, { status: 500 });
  }
}
