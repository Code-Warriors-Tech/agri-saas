export function isOrganizationActive(status?: string | null) {
  return (status ?? "active") === "active";
}

export function organizationSuspendedMessage() {
  return "This organization has been suspended. Contact platform support.";
}
