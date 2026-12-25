import { FormEvent, useState } from "react";
import { deleteTask, updateTask } from "../../kernel/api";
import { taskMetaLabel, type Task } from "./types";

type TaskEditModalProps = {
  task: Task;
  onClose: () => void;
  onSaved: () => void;
};

export function TaskEditModal({ task, onClose, onSaved }: TaskEditModalProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [location, setLocation] = useState(task.location ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = saving || deleting;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateTask(task.id, { title, description, location, dueDate });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save task.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteTask(task.id);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete task.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-labelledby="task-edit-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Today</p>
        <h2 id="task-edit-title">{task.title}</h2>
        <p className="lede">{taskMetaLabel(task)}</p>

        <form className="form" onSubmit={onSubmit}>
          <label>
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </label>
          <label>
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional notes"
              rows={3}
            />
          </label>
          <label>
            Location
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Optional place"
            />
          </label>
          <label>
            Date
            <input
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </label>
          <p className="lede">
            Description, location, and date are optional. Leave the date blank to move this to
            the inbox.
          </p>

          {error ? <p className="error">{error}</p> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={busy}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button className="button secondary" type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="button secondary" type="button" onClick={onDelete} disabled={busy}>
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
