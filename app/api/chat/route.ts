import { NextResponse } from "next/server";
import { requirePermission } from "../../../lib/api-auth";
import { getAssistantReply, parseChatLocale } from "../../../lib/chat-assistant";
import { prisma } from "../../../lib/prisma";
import { translate } from "../../../lib/i18n";
import { enforceRateLimit } from "../../../lib/rate-limit";
import { clampText } from "../../../lib/security";
import { farmIdsForUser } from "../../../lib/scope";

type ChatMessage = {
  role?: string;
  content?: string;
};

const MAX_CHAT_MESSAGE_LENGTH = 2000;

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
    const auth = await requirePermission("canUseChatAssistant");
    if (auth.error) {
      return auth.error;
    }

    const rateLimited = enforceRateLimit(
      request,
      `chat:${auth.user!.id}`,
      30,
      60 * 1000,
    );
    if (rateLimited) {
      return rateLimited;
    }

    const body = (await request.json()) as { messages?: ChatMessage[]; locale?: string };
    locale = parseChatLocale(body.locale);
    const latestMessage = body.messages?.filter((message) => message.role === "user").at(-1);
    const rawMessage = typeof latestMessage?.content === "string" ? latestMessage.content : "";
    const message = clampText(rawMessage, MAX_CHAT_MESSAGE_LENGTH);

    if (!message.trim()) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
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
