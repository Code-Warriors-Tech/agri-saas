import { prisma } from "../lib/prisma";

/** Removes all tenant/operational data. Optionally keeps SUPER_ADMIN accounts. */
export async function clearAllTenantData(preserveSuperAdmins = true) {
  await prisma.activityLog.deleteMany();
  await prisma.weatherLog.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.harvestLog.deleteMany();
  await prisma.pestReport.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.cropCycle.deleteMany();
  await prisma.inventoryLog.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.organizationInvitation.deleteMany();
  await prisma.livestockRecord.deleteMany();
  await prisma.livestock.deleteMany();
  await prisma.field.deleteMany();
  await prisma.farm.deleteMany();
  await prisma.crop.deleteMany();

  if (preserveSuperAdmins) {
    const superAdmins = await prisma.user.findMany({
      where: { role: "SUPER_ADMIN" },
      select: { id: true },
    });
    const superAdminIds = superAdmins.map((user) => user.id);

    await prisma.account.deleteMany({
      where: { userId: { notIn: superAdminIds } },
    });
    await prisma.session.deleteMany({
      where: { userId: { notIn: superAdminIds } },
    });
    await prisma.user.deleteMany({
      where: { role: { not: "SUPER_ADMIN" } },
    });
    await prisma.user.updateMany({
      where: { role: "SUPER_ADMIN" },
      data: { organizationId: null },
    });
  } else {
    await prisma.account.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
  }

  await prisma.organization.deleteMany();
}
