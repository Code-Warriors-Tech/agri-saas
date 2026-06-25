"use client";

import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { DataList } from "../../components/DataList";
import { Button } from "../../components/Button";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";
import { useLanguage } from "../../components/LanguageSelector";
import { usePermissions } from "../../hooks/usePermissions";

type TaskRow = {
  id: string;
  title: string;
  owner: string;
  due: string;
  priority: string;
  status: string;
};

export default function TasksPage() {
  const { can, isReadOnly } = usePermissions();
  const { t } = useLanguage();
  const canCreate = can("canManageTasks") && !isReadOnly;
  const canDelete = can("canDeleteTasks");
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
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
        throw new Error(data.error ?? t("tasks.errors.createFailed"));
      }

      setForm({ title: "", description: "", priority: "MEDIUM", dueDate: "" });
      setShowForm(false);
      await loadTasks();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("tasks.errors.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemoveTask(task: TaskRow) {
    if (!window.confirm(t("tasks.confirmRemove", { title: task.title }))) {
      return;
    }

    setError("");
    setDeletingId(task.id);

    try {
      const response = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? t("tasks.errors.deleteFailed"));
      }

      await loadTasks();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : t("tasks.errors.deleteFailed"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="page">
      <PageHeader
        title={t("tasks.title")}
        description={t("tasks.description")}
        actions={
          canCreate ? (
            <Button variant="primary" type="button" onClick={() => setShowForm((open) => !open)}>
              {t("tasks.create")}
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
                {t("tasks.form.title")}
                <input
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder={t("tasks.form.titlePlaceholder")}
                  required
                />
              </label>
              <label>
                {t("tasks.form.priority")}
                <select
                  value={form.priority}
                  onChange={(event) => setForm({ ...form, priority: event.target.value })}
                >
                  <option value="LOW">{t("tasks.priority.low")}</option>
                  <option value="MEDIUM">{t("tasks.priority.medium")}</option>
                  <option value="HIGH">{t("tasks.priority.high")}</option>
                  <option value="URGENT">{t("tasks.priority.urgent")}</option>
                </select>
              </label>
              <label>
                {t("tasks.form.dueDate")}
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                />
              </label>
              <label className="full-width">
                {t("tasks.form.description")}
                <textarea
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  rows={3}
                  placeholder={t("tasks.form.descriptionPlaceholder")}
                />
              </label>
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <div className="form-actions">
              <Button type="button" onClick={() => setShowForm(false)}>
                {t("common.cancel")}
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? t("tasks.form.submitting") : t("tasks.form.submit")}
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {error && !showForm ? <p className="form-error">{error}</p> : null}

      <section className="section">
        {loading ? (
          <p className="form-hint">{t("tasks.loading")}</p>
        ) : (
          <DataList
            rows={tasks}
            rowKey={(task) => task.id}
            emptyMessage={t("tasks.emptyLong")}
            columns={[
              { key: "title", label: t("tasks.table.task") },
              { key: "owner", label: t("tasks.table.owner"), hideOnMobile: true },
              { key: "due", label: t("tasks.table.due") },
              { key: "priority", label: t("tasks.table.priority"), hideOnMobile: true },
              { key: "status", label: t("tasks.table.status") },
              ...(canDelete
                ? [
                    {
                      key: "actions",
                      label: t("tasks.table.actions"),
                      hideOnMobile: true,
                      render: (task: TaskRow) => (
                        <Button
                          variant="table"
                          type="button"
                          disabled={deletingId === task.id}
                          onClick={() => handleRemoveTask(task)}
                        >
                          {deletingId === task.id ? t("common.removing") : t("common.remove")}
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        )}
      </section>
    </div>
  );
}
