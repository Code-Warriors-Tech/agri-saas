import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function parseEnvFile(path) {
  const values = {};
  const content = readFileSync(path, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const index = trimmed.indexOf("=");
    if (index === -1) {
      continue;
    }

    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[key] = value;
  }

  return values;
}

function deriveDirectUrl(databaseUrl) {
  const url = new URL(databaseUrl);
  url.hostname = url.hostname.replace("-pooler", "");
  return url.toString();
}

function syncEnv(key, value) {
  execSync(`npx vercel env add ${key} production --force`, {
    input: value,
    stdio: ["pipe", "inherit", "inherit"],
  });
  console.log(`synced ${key}`);
}

const sourcePath = resolve(process.cwd(), ".env.agrisas");
const env = parseEnvFile(sourcePath);
const databaseUrl = env.DATABASE_URL?.trim();

if (!databaseUrl) {
  console.error("DATABASE_URL missing from .env.agrisas");
  process.exit(1);
}

const productionUrl =
  process.env.VERCEL_PRODUCTION_URL?.trim() ||
  "https://agri-saas-abdulrahman-sadiqs-projects-277346a1.vercel.app";

const directUrl = env.DIRECT_URL?.trim() || deriveDirectUrl(databaseUrl);

syncEnv("DATABASE_URL", databaseUrl);
syncEnv("DIRECT_URL", directUrl);
syncEnv("NEXTAUTH_URL", productionUrl);

if (env.NEXTAUTH_SECRET?.trim()) {
  syncEnv("NEXTAUTH_SECRET", env.NEXTAUTH_SECRET.trim());
}

console.log("Production database env synced from agrisas.");
