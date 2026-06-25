"use client";

import { type FormEvent, useEffect, useState } from "react";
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
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "MEDIUM",
    dueDate: "",
  });

  async function loadTasks() {
    const response = await fetch("/api/tasks");
    const data = (await response.json()) as { tasks?: TaskRow[] };
    setTasks(data.tasks ?? []);
  }

  useEffect(() => {
    loadTasks().finally(() => setLoading(false));
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to create task.");
      }

      setForm({ title: "", description: "", priority: "MEDIUM", dueDate: "" });
      setShowForm(false);
      await loadTasks();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to create task.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Tasks & workforce"
        description="Assign field work, track completion status, and monitor deadlines."
        actions={
          canCreate ? (
            <Button variant="primary" type="button" onClick={() => setShowForm((open) => !open)}>
              Create task
            </Button>
          ) : null
        }
      />

      <ReadOnlyBanner />

      {showForm && canCreate ? (
        <section className="section">
          <form className="farm-form" onSubmit={handleCreate}>
            <div className="form-grid">
              <label>
                Task title
                <input
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="e.g. Irrigate maize field"
                  required
                />
              </label>
              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={(event) => setForm({ ...form, priority: event.target.value })}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </label>
              <label>
                Due date
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                />
              </label>
              <label className="full-width">
                Description
                <textarea
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  rows={3}
                  placeholder="Optional details for the assignee"
                />
              </label>
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <div className="form-actions">
              <Button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating…" : "Save task"}
              </Button>
            </div>
          </form>
        </section>
      ) : null}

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
