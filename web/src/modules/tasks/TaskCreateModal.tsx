import { FormEvent, useState } from "react";
import { createTask } from "../../kernel/api";

type TaskCreateModalProps = {
  date: string;
  onClose: () => void;
  onSaved: () => void;
};

export function TaskCreateModal({ date, onClose, onSaved }: TaskCreateModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [dueDate, setDueDate] = useState(date);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createTask({ title, description, location, dueDate });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add task.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-labelledby="task-create-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Today</p>
        <h2 id="task-create-title">New Task</h2>
        <p className="lede">Add a task without leaving Today.</p>

        <form className="form" onSubmit={onSubmit}>
          <label>
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Buy coffee"
              required
              autoFocus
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
            Description, location, and date are optional. Leave the date blank to keep this in
            the inbox.
          </p>

          {error ? <p className="error">{error}</p> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Adding…" : "Add task"}
            </button>
            <button className="button secondary" type="button" onClick={onClose} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
