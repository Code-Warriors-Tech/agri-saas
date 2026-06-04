import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/api-auth";
import { formatLivestockSpecies } from "../../../lib/livestock";
import { prisma } from "../../../lib/prisma";
import { farmIdsForUser } from "../../../lib/scope";

type ChatMessage = {
  role?: string;
  content?: string;
};

function normalizeMessage(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

async function loadFarmContext(user: { id: string; organizationId: string | null }) {
  const farmIds = await farmIdsForUser(prisma, user);
  if (farmIds.length === 0) {
    return {
      farms: [] as { name: string; region: string; status: string; crops: { name: string }[] }[],
      crops: [] as { name: string; farmCrops: { name: string }[] }[],
      livestock: [] as { label: string; species: string; headCount: number; healthStatus: string; farm: { name: string } }[],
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

function getAssistantReply(
  message: string,
  farms: { name: string; region: string; status: string; crops: { name: string }[] }[],
  crops: { name: string; farmCrops: { name: string }[] }[],
  livestock: { label: string; species: string; headCount: number; healthStatus: string; farm: { name: string } }[]
) {
  const attentionFarms = farms.filter((farm) => farm.status.toLowerCase() !== "active" && farm.status.toLowerCase() !== "healthy");

  if (!message) {
    return "Ask me about farm status, crop actions, subscriptions, or where to find something in AgriSaaS.";
  }

  if (farms.length === 0) {
    return "You have no farms yet. Add a farm under Farms, then connect crops and inventory.";
  }

  if (message.includes("attention") || message.includes("issue") || message.includes("status") || message.includes("irrigation")) {
    if (attentionFarms.length === 0) {
      return "All farms look healthy. Monitor moisture and tasks from the Farms and Crops pages.";
    }

    const summary = attentionFarms
      .map((farm) => `${farm.name} in ${farm.region}: ${farm.status}`)
      .join("; ");
    return `These farms need attention: ${summary}.`;
  }

  if (message.includes("crop") || message.includes("action") || message.includes("task") || message.includes("harvest")) {
    if (crops.length === 0) {
      return "No crops are linked to your farms yet. Add crops from the Crops page.";
    }

    const summary = crops
      .map((crop) => `${crop.name} at ${crop.farmCrops[0]?.name ?? "unassigned farm"}`)
      .join("; ");
    return `Crops on your account: ${summary}.`;
  }

  if (message.includes("farm") || message.includes("location") || message.includes("region")) {
    const summary = farms
      .map((farm) => `${farm.name} (${farm.region}, ${farm.crops.length} crops, ${farm.status})`)
      .join("; ");
    return `You have ${farms.length} farm(s): ${summary}.`;
  }

  if (
    message.includes("livestock") ||
    message.includes("cattle") ||
    message.includes("herd") ||
    message.includes("animal") ||
    message.includes("poultry")
  ) {
    if (livestock.length === 0) {
      return "No livestock registered yet. Add herds under Livestock or on a farm detail page.";
    }

    const needsCare = livestock.filter(
      (item) => item.healthStatus === "CRITICAL" || item.healthStatus === "TREATMENT"
    );
    const summary = livestock
      .map(
        (item) =>
          `${item.label} (${formatLivestockSpecies(item.species)}, ${item.headCount} head, ${item.farm.name})`
      )
      .join("; ");
    if (needsCare.length > 0 && (message.includes("attention") || message.includes("health"))) {
      return `${needsCare.length} group(s) need care. All livestock: ${summary}.`;
    }
    return `Livestock on your farms: ${summary}.`;
  }

  if (message.includes("subscription") || message.includes("billing") || message.includes("plan") || message.includes("premium")) {
    return "Open Settings or Subscription to view and update your workspace plan.";
  }

  return "I can help with farms, crops, livestock, tasks, and subscriptions. Try asking which farms need attention.";
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const latestMessage = body.messages?.filter((message) => message.role === "user").at(-1);
    const message = normalizeMessage(latestMessage?.content);

    if (auth.error) {
      return NextResponse.json({
        reply: getAssistantReply(message, [], [], []),
      });
    }

    const { farms, crops, livestock } = await loadFarmContext(auth.user!);
    const reply = getAssistantReply(message, farms, crops, livestock);

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { reply: "I could not reach your farm data right now. Try again in a moment." },
      { status: 500 }
    );
  }
}
