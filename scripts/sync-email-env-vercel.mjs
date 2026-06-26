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

const envPath = resolve(process.cwd(), ".env");
const env = parseEnvFile(envPath);

const keys = [
  "BREVO_API_KEY",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_SECURE",
  "SMTP_USER",
  "SMTP_PASS",
  "EMAIL_FROM",
];

const productionUrl = process.env.VERCEL_PRODUCTION_URL?.trim() || "https://agrisas.vercel.app";
env.NEXTAUTH_URL = productionUrl;

for (const key of [...keys, "NEXTAUTH_URL"]) {
  const value = env[key]?.trim();
  if (!value) {
    console.log(`skip ${key} (not set locally)`);
    continue;
  }

  try {
    execSync(`npx vercel env add ${key} production --force`, {
      input: value,
      stdio: ["pipe", "inherit", "inherit"],
    });
    console.log(`synced ${key}`);
  } catch (error) {
    console.error(`failed ${key}:`, error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
