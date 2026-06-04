"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { DataList } from "../../components/DataList";
import { Button } from "../../components/Button";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { usePermissions } from "../../hooks/usePermissions";

type TaskRow = {
  title: string;
  owner: string;
  due: string;
  priority: string;
  status: string;
};

export default function TasksPage() {
  const { can, isReadOnly } = usePermissions();
  const canCreate = can("canManageTasks") && !isReadOnly;
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tasks")
      .then((res) => res.json())
      .then((data: { tasks?: TaskRow[] }) => setTasks(data.tasks ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="Tasks & workforce"
        description="Assign field work, track completion status, and monitor deadlines."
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
        {loading ? (
          <p className="form-hint">Loading tasks…</p>
        ) : (
          <DataList
            rows={tasks}
            rowKey={(task) => `${task.title}-${task.due}`}
            emptyMessage="No tasks yet. Create tasks to schedule field and maintenance work."
            columns={[
              { key: "title", label: "Task" },
              { key: "owner", label: "Owner", hideOnMobile: true },
              { key: "due", label: "Due" },
              { key: "priority", label: "Priority", hideOnMobile: true },
              { key: "status", label: "Status" },
            ]}
          />
        )}
      </section>
    </div>
  );
}
