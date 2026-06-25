export function isSuperAdmin(role?: string | null) {
  return role === "SUPER_ADMIN";
}

export type ScopedUser = {
  id: string;
  organizationId: string | null;
  role?: string | null;
};
