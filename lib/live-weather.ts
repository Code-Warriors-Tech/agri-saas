type Coordinates = { latitude: number; longitude: number; accuracy: "gps" | "region" };

type WeatherReading = {
  temperature: number;
  humidity: number;
  rainfall: number;
  windSpeed: number;
  conditions: string;
  observedAt: string;
  location: string;
  locationAccuracy: "gps" | "region";
  advice: string;
  adviceSource: "ai" | "rules";
};

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 8_000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("Weather service timed out. Please try again shortly.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function weatherLabel(code: number) {
  const labels: Record<number, string> = {
    0: "Clear sky", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain", 80: "Rain showers", 81: "Heavy showers", 82: "Violent showers", 95: "Thunderstorm",
  };
  return labels[code] ?? "Weather conditions recorded";
}

function parseCoordinates(value: unknown): Coordinates | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as { lat?: unknown; lng?: unknown; latitude?: unknown; longitude?: unknown };
  const latitude = Number(candidate.lat ?? candidate.latitude);
  const longitude = Number(candidate.lng ?? candidate.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude, accuracy: "gps" };
}

async function resolveCoordinates(region: string, gpsCoordinates: unknown): Promise<Coordinates> {
  const gps = parseCoordinates(gpsCoordinates);
  if (gps) return gps;
  const query = new URLSearchParams({ name: `${region}, Nigeria`, count: "1", language: "en", format: "json" });
  const response = await fetchWithTimeout(`https://geocoding-api.open-meteo.com/v1/search?${query}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Location lookup failed.");
  const payload = await response.json() as { results?: { latitude?: number; longitude?: number }[] };
  const result = payload.results?.[0];
  if (!result || !Number.isFinite(result.latitude) || !Number.isFinite(result.longitude)) throw new Error("Farm location could not be resolved. Add GPS coordinates to the farm.");
  return { latitude: result.latitude!, longitude: result.longitude!, accuracy: "region" };
}

function ruleAdvice(reading: Omit<WeatherReading, "advice" | "adviceSource">) {
  const alerts: string[] = [];
  if (reading.rainfall >= 2 || /rain|shower|thunder/i.test(reading.conditions)) alerts.push("Pause irrigation and check drainage, crop beds, and animal shelters.");
  if (reading.temperature >= 34) alerts.push("Provide shade and clean water for livestock; inspect heat-sensitive crops.");
  if (reading.windSpeed >= 30) alerts.push("Secure covers, young plants, and loose farm equipment.");
  if (reading.humidity >= 85) alerts.push("Inspect crops for fungal disease and improve ventilation where possible.");
  return alerts[0] ?? "Conditions are stable. Continue scheduled field and livestock checks.";
}

async function aiAdvice(reading: Omit<WeatherReading, "advice" | "adviceSource">) {
  const key = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_WEATHER_MODEL?.trim();
  if (!key || !model) return null;
  const prompt = `You are an agricultural weather assistant for a Nigerian farm. Based only on this live reading, give one concise, practical, non-medical action (max 35 words). Do not invent forecasts or measurements. Reading: ${JSON.stringify(reading)}.`;
  try {
    const response = await fetchWithTimeout("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: prompt, max_output_tokens: 80 }),
      cache: "no-store",
    }, 10_000);
    if (!response.ok) return null;
    const payload = await response.json() as { output_text?: unknown };
    return typeof payload.output_text === "string" && payload.output_text.trim() ? payload.output_text.trim() : null;
  } catch {
    return null;
  }
}

export async function getLiveFarmWeather(farm: { name: string; region: string; gpsCoordinates: unknown }): Promise<WeatherReading> {
  const coordinates = await resolveCoordinates(farm.region, farm.gpsCoordinates);
  const parameters = new URLSearchParams({ latitude: String(coordinates.latitude), longitude: String(coordinates.longitude), current: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code", timezone: "auto" });
  const response = await fetchWithTimeout(`https://api.open-meteo.com/v1/forecast?${parameters}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Live weather service is unavailable.");
  const payload = await response.json() as { current?: { temperature_2m?: number; relative_humidity_2m?: number; precipitation?: number; wind_speed_10m?: number; weather_code?: number; time?: string } };
  const current = payload.current;
  if (!current || !Number.isFinite(current.temperature_2m)) throw new Error("Live weather data is unavailable for this farm.");
  const base = { temperature: current.temperature_2m!, humidity: current.relative_humidity_2m ?? 0, rainfall: current.precipitation ?? 0, windSpeed: current.wind_speed_10m ?? 0, conditions: weatherLabel(current.weather_code ?? -1), observedAt: current.time ?? new Date().toISOString(), location: `${farm.name}, ${farm.region}`, locationAccuracy: coordinates.accuracy };
  const advice = await aiAdvice(base);
  return { ...base, advice: advice ?? ruleAdvice(base), adviceSource: advice ? "ai" : "rules" };
}
