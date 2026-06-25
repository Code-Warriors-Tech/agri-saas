import "./load-env";
import { UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { clearAllTenantData } from "./clear-tenant-data";
import { prisma } from "../lib/prisma";

async function main() {
  console.log("🌱 Seeding platform (live-data mode — no demo tenants)…");

  await clearAllTenantData(true);

  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase() ?? "superadmin@agrisaas.ng";
  const password = process.env.SUPER_ADMIN_PASSWORD ?? "password123";
  const hashedPassword = await bcrypt.hash(password, 10);

  const superAdmin = await prisma.user.upsert({
    where: { email },
    update: {
      role: UserRole.SUPER_ADMIN,
      organizationId: null,
      emailVerified: new Date(),
    },
    create: {
      email,
      password: hashedPassword,
      name: "Platform Super Admin",
      role: UserRole.SUPER_ADMIN,
      organizationId: null,
      emailVerified: new Date(),
    },
  });

  console.log("✅ Platform ready for live data.");
  console.log(`   Super Admin: ${superAdmin.email}`);
  console.log("   Tenant data comes from real sign-ups — run npm run db:clear-mock to wipe demo data.");
}

main()
  .catch((error) => {
    console.error("❌ Error during seeding:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
