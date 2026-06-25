import type { ScopedUser } from "./super-admin";
import { isSuperAdmin } from "./super-admin";

export function farmWhereForUser(user: ScopedUser) {
  if (isSuperAdmin(user.role)) {
    return {};
  }

  if (user.organizationId) {
    return { organizationId: user.organizationId };
  }

  return { ownerId: user.id };
}

export async function farmIdsForUser(
  prisma: { farm: { findMany: (args: object) => Promise<{ id: string }[]> } },
  user: ScopedUser,
) {
  const farms = await prisma.farm.findMany({
    where: farmWhereForUser(user),
    select: { id: true },
  });
  return farms.map((f) => f.id);
}

export function cropInFarmScope(cropId: string, farmIds: string[]) {
  return {
    id: cropId,
    farmCrops: { some: { id: { in: farmIds } } },
  };
}
