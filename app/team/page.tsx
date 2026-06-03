import { PageHeader } from "../../components/PageHeader";
import { TeamManager } from "../../components/TeamManager";

export default function TeamPage() {
  return (
    <div className="page">
      <PageHeader
        title="Team & workforce"
        description="Invite workers, assign roles, and control who can manage farms, tasks, inventory, and analytics."
      />

      <TeamManager />
    </div>
  );
}
