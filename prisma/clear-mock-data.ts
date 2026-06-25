import "./load-env";
import { clearAllTenantData } from "./clear-tenant-data";

async function main() {
  console.log("🧹 Clearing mock/demo tenant data…");
  await clearAllTenantData(true);
  console.log("✅ Mock data cleared. SUPER_ADMIN accounts were preserved.");
  console.log("   Real sign-ups and operational data will now appear live in Platform admin.");
}

main()
  .catch((error) => {
    console.error("❌ Failed to clear mock data:", error);
    process.exit(1);
  })
  .finally(async () => {
    const { prisma } = await import("../lib/prisma");
    await prisma.$disconnect();
  });
