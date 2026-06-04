import { NextResponse } from "next/server";
import { requirePermission } from "../../../../../lib/api-auth";
import { isValidLivestockRecordType } from "../../../../../lib/livestock";
import { mapLivestockRecord } from "../../../../../lib/mappers";
import { prisma } from "../../../../../lib/prisma";
import { farmIdsForUser } from "../../../../../lib/scope";

type RouteContext = { params: { id: string } };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const auth = await requirePermission("canManageLivestock");
    if (auth.error) {
      return auth.error;
    }

    const farmIds = await farmIdsForUser(prisma, auth.user!);
    const livestock = await prisma.livestock.findFirst({
      where: { id: params.id, farmId: { in: farmIds } },
    });

    if (!livestock) {
      return NextResponse.json({ error: "Livestock record not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      type?: string;
      title?: string;
      notes?: string;
      recordedAt?: string;
      weightKg?: number;
    };

    const type = body.type?.trim() || "other";
    const title = body.title?.trim();

    if (!title) {
      return NextResponse.json({ error: "Record title is required." }, { status: 400 });
    }

    if (!isValidLivestockRecordType(type)) {
      return NextResponse.json({ error: "Invalid record type." }, { status: 400 });
    }

    const recordedAt = body.recordedAt ? new Date(body.recordedAt) : new Date();
    if (Number.isNaN(recordedAt.getTime())) {
      return NextResponse.json({ error: "Invalid record date." }, { status: 400 });
    }

    const record = await prisma.livestockRecord.create({
      data: {
        livestockId: livestock.id,
        type,
        title,
        notes: body.notes?.trim() || null,
        recordedAt,
      },
    });

    if (type === "weight" && body.weightKg != null && body.weightKg > 0) {
      await prisma.livestock.update({
        where: { id: livestock.id },
        data: { weightKg: body.weightKg },
      });
    }

    return NextResponse.json({ record: mapLivestockRecord(record) }, { status: 201 });
  } catch (error) {
    console.error("[livestock records POST]", error);
    return NextResponse.json({ error: "Unable to add livestock record." }, { status: 500 });
  }
}
