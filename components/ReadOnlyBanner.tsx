"use client";

import { usePermissions } from "../hooks/usePermissions";
import { formatRole } from "../lib/permissions";

export function ReadOnlyBanner() {
  const { isReadOnly, roleLabel } = usePermissions();

  if (!isReadOnly) {
    return null;
  }

  return (
    <div className="read-only-banner" role="status">
      <strong>Read-only mode</strong>
      <span>You are signed in as {roleLabel}. You can view data but cannot make changes.</span>
    </div>
  );
}
