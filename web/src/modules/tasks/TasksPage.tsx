import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  createTask,
  deleteTask,
  fetchTasks,
  setTaskStatus,
  todayDate,
  updateTask,
} from "../../kernel/api";
import { taskMetaLabel, type Task } from "./types";

type TaskFormState = {
  title: string;
  description: string;
  location: string;
  dueDate: string;
};

const emptyForm: TaskFormState = {
  title: "",
  description: "",
  location: "",
  dueDate: "",
};

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [form, setForm] = useState<TaskFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const date = todayDate();

  async function load() {
    const payload = await fetchTasks();
    setTasks(payload.tasks);
  }

  useEffect(() => {
    load().catch(() => setError("Could not load tasks."));
  }, []);

  const inbox = useMemo(
    () => tasks.filter((task) => task.dueDate == null && task.status === "open"),
    [tasks],
  );
  const dated = useMemo(
    () =>
      tasks
        .filter((task) => task.dueDate != null && task.status === "open")
        .sort((left, right) => (left.dueDate ?? "").localeCompare(right.dueDate ?? "")),
    [tasks],
  );
  const completed = useMemo(
    () => tasks.filter((task) => task.status === "done"),
    [tasks],
  );

  function startEdit(task: Task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description ?? "",
      location: task.location ?? "",
      dueDate: task.dueDate ?? "",
    });
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        await updateTask(editingId, form);
      } else {
        await createTask(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save task.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(task: Task) {
    setError(null);
    try {
      await setTaskStatus(task.id, task.status === "done" ? "open" : "done", date);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update task.");
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await deleteTask(id);
      if (editingId === id) {
        resetForm();
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete task.");
    }
  }

  function renderList(items: Task[], empty: string) {
    if (items.length === 0) {
      return <p className="empty">{empty}</p>;
    }

    return (
      <ul className="habit-list">
        {items.map((task) => (
          <li key={task.id}>
            <div>
              <strong>{task.title}</strong>
              <p>
                {taskMetaLabel(task)}
                {task.status === "done" ? " · Done" : ""}
              </p>
              {task.description ? <p>{task.description}</p> : null}
            </div>
            <div className="actions">
              <button className="button secondary" type="button" onClick={() => toggle(task)}>
                {task.status === "done" ? "Reopen" : "Done"}
              </button>
              <button className="button secondary" type="button" onClick={() => startEdit(task)}>
                Edit
              </button>
              <button className="button secondary" type="button" onClick={() => remove(task.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="stack">
      <header>
        <p className="eyebrow">Tasks</p>
        <h1>Task board</h1>
        <p className="lede">
          Add and manage tasks here. Today shows every open task, including overdue and inbox
          items.
        </p>
      </header>

      <section className="panel">
        <h2>{editingId ? "Edit task" : "New task"}</h2>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Title
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Buy coffee"
              required
            />
          </label>
          <label>
            Description
            <textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Optional notes"
              rows={3}
            />
          </label>
          <label>
            Location
            <input
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
              placeholder="Optional place"
            />
          </label>
          <label>
            Date
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
            />
          </label>
          <p className="lede">
            Description, location, and date are optional. Leave the date blank to keep this in
            the inbox.
          </p>

          {error ? <p className="error">{error}</p> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add task"}
            </button>
            {editingId ? (
              <>
                <button className="button secondary" type="button" onClick={resetForm}>
                  Cancel
                </button>
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => remove(editingId)}
                >
                  Delete
                </button>
              </>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Inbox</h2>
        {renderList(inbox, "No inbox tasks.")}
      </section>

      <section className="panel">
        <h2>Dated</h2>
        {renderList(dated, "No dated tasks.")}
      </section>

      <section className="panel">
        <h2>Completed</h2>
        {renderList(completed, "No completed tasks yet.")}
      </section>
    </div>
  );
}
