export function farmWhereForUser(user: { id: string; organizationId: string | null }) {
  if (user.organizationId) {
    return { organizationId: user.organizationId };
  }
  return { ownerId: user.id };
}

export async function farmIdsForUser(
  prisma: { farm: { findMany: (args: object) => Promise<{ id: string }[]> } },
  user: { id: string; organizationId: string | null }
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
