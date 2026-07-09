import { readFileSync } from "node:fs";

for (const file of [".env", ".env.agrisas"]) {
  const content = readFileSync(file, "utf8");
  console.log(`\n${file}:`);

  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const match = content.match(new RegExp(`^${key}=(.+)$`, "m"));
    if (!match) {
      console.log(`  ${key}: (missing)`);
      continue;
    }

    let value = match[1].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    try {
      const url = new URL(value);
      console.log(`  ${key}: host=${url.hostname} db=${url.pathname}`);
    } catch {
      console.log(`  ${key}: (invalid URL)`);
    }
  }
}
