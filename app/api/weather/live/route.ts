import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/api-auth";
import { getLiveFarmWeather } from "../../../../lib/live-weather";
import { prisma } from "../../../../lib/prisma";
import { farmIdsForUser } from "../../../../lib/scope";
import { enforceRateLimit } from "../../../../lib/rate-limit";

type CachedWeather = Awaited<ReturnType<typeof getLiveFarmWeather>>;
const weatherCache = new Map<string, { expiresAt: number; weather: CachedWeather }>();
const WEATHER_CACHE_MS = 5 * 60 * 1000;

export async function GET(request: Request) {
  const rateLimited = enforceRateLimit(request, "live-weather", 30, 60 * 1000);
  if (rateLimited) return rateLimited;
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const ids = await farmIdsForUser(prisma, auth.user!);
  const farmId = new URL(request.url).searchParams.get("farmId") ?? ids[0];
  if (!farmId || !ids.includes(farmId)) return NextResponse.json({ error: "Farm not found." }, { status: 404 });
  const farm = await prisma.farm.findFirst({ where: { id: farmId }, select: { name: true, region: true, gpsCoordinates: true } });
  if (!farm) return NextResponse.json({ error: "Farm not found." }, { status: 404 });
  try {
    const cached = weatherCache.get(farmId);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json({ weather: cached.weather }, { headers: { "Cache-Control": "private, max-age=60" } });
    }
    const weather = await getLiveFarmWeather(farm);
    weatherCache.set(farmId, { weather, expiresAt: Date.now() + WEATHER_CACHE_MS });
    return NextResponse.json({ weather }, { headers: { "Cache-Control": "private, max-age=60" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load live weather." }, { status: 503 });
  }
}
