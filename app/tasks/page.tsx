"use client";

import { PageHeader } from "../../components/PageHeader";
import { DataList } from "../../components/DataList";
import { Button } from "../../components/Button";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { usePermissions } from "../../hooks/usePermissions";

const tasks = [
  { title: "Inspect irrigation pump", owner: "Ibrahim Musa", due: "May 12, 2026", priority: "High", status: "In progress" },
  { title: "Schedule cassava harvest", owner: "Amina Bello", due: "May 18, 2026", priority: "Urgent", status: "Pending" },
  { title: "Order NPK from Kaduna depot", owner: "Amina Bello", due: "May 20, 2026", priority: "Medium", status: "Pending" },
  { title: "Massey Ferguson tractor service", owner: "Chidi Okafor", due: "May 22, 2026", priority: "Normal", status: "Planned" },
];

export default function TasksPage() {
  const { can, isReadOnly } = usePermissions();
  const canCreate = can("canManageTasks") && !isReadOnly;

  return (
    <div className="page">
      <PageHeader
        title="Tasks & workforce"
        description="Assign field work, track completion status, and monitor deadlines across your Nigerian farm teams."
        actions={
          canCreate ? (
            <Button variant="primary" type="button">
              Create task
            </Button>
          ) : null
        }
      />

      <ReadOnlyBanner />

      <section className="section">
        <DataList
          rows={tasks}
          rowKey={(task) => task.title}
          columns={[
            { key: "title", label: "Task" },
            { key: "owner", label: "Assigned to", hideOnMobile: true },
            { key: "due", label: "Due date" },
            {
              key: "priority",
              label: "Priority",
              render: (task) => <span className={`status-pill ${task.priority === "Urgent" ? "attention" : "healthy"}`}>{task.priority}</span>,
            },
            { key: "status", label: "Status" },
          ]}
        />
      </section>
    </div>
  );
}
