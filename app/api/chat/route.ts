import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { getAssistantReply, parseChatLocale } from "../../../lib/chat-assistant";
import { prisma } from "../../../lib/prisma";
import { translate } from "../../../lib/i18n";
import { farmIdsForUser } from "../../../lib/scope";

type ChatMessage = {
  role?: string;
  content?: string;
};

async function loadFarmContext(user: { id: string; organizationId: string | null }) {
  const farmIds = await farmIdsForUser(prisma, user);
  if (farmIds.length === 0) {
    return {
      farms: [] as { name: string; region: string; status: string; crops: { name: string }[] }[],
      crops: [] as { name: string; farmCrops: { name: string }[] }[],
      livestock: [] as {
        label: string;
        species: string;
        headCount: number;
        healthStatus: string;
        farm: { name: string };
      }[],
    };
  }

  const [farms, crops, livestock] = await Promise.all([
    prisma.farm.findMany({
      where: { id: { in: farmIds } },
      include: { crops: { select: { name: true } } },
      take: 10,
    }),
    prisma.crop.findMany({
      where: { farmCrops: { some: { id: { in: farmIds } } } },
      include: { farmCrops: { select: { name: true } } },
      take: 10,
    }),
    prisma.livestock.findMany({
      where: { farmId: { in: farmIds } },
      include: { farm: { select: { name: true } } },
      take: 10,
    }),
  ]);

  return { farms, crops, livestock };
}

export async function POST(request: Request) {
  let locale = "en" as ReturnType<typeof parseChatLocale>;

  try {
    const auth = await requireAuth();
    const body = (await request.json()) as { messages?: ChatMessage[]; locale?: string };
    locale = parseChatLocale(body.locale);
    const latestMessage = body.messages?.filter((message) => message.role === "user").at(-1);
    const message = typeof latestMessage?.content === "string" ? latestMessage.content : "";

    if (auth.error) {
      return auth.error;
    }

    const { farms, crops, livestock } = await loadFarmContext(auth.user!);
    const reply = getAssistantReply(message, locale, farms, crops, livestock);

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { reply: translate(locale, "assistant.replies.serverError") },
      { status: 500 },
    );
  }
}
