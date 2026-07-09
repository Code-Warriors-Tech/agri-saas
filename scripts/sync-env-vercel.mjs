import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function parseEnvFile(path) {
  const values = {};
  if (!existsSync(path)) {
    return values;
  }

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

const envPath = resolve(process.cwd(), ".env");
const env = parseEnvFile(envPath);

const productionUrl =
  process.env.VERCEL_PRODUCTION_URL?.trim() ||
  "https://agri-saas-abdulrahman-sadiqs-projects-277346a1.vercel.app";

if (env.NEXTAUTH_URL) {
  env.NEXTAUTH_URL = productionUrl;
}

const skipKeys = new Set(["VERCEL_OIDC_TOKEN"]);

for (const [key, value] of Object.entries(env)) {
  if (skipKeys.has(key) || !value?.trim()) {
    console.log(`skip ${key}`);
    continue;
  }

  try {
    execSync(`npx vercel env add ${key} production --force`, {
      input: value.trim(),
      stdio: ["pipe", "inherit", "inherit"],
    });
    console.log(`synced ${key}`);
  } catch (error) {
    console.error(`failed ${key}:`, error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
