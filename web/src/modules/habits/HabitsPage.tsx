import { FormEvent, useEffect, useState } from "react";
import {
  archiveHabit,
  createHabit,
  fetchHabits,
  updateHabit,
} from "../../kernel/api";
import {
  emptyHabitForm,
  habitScheduleLabel,
  habitToForm,
  weekdayLabels,
  type Habit,
  type HabitFormState,
} from "./types";

export function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [form, setForm] = useState<HabitFormState>(emptyHabitForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const payload = await fetchHabits();
    setHabits(payload.habits);
  }

  useEffect(() => {
    load().catch(() => setError("Could not load habits."));
  }, []);

  function startEdit(habit: Habit) {
    setEditingId(habit.id);
    setForm(habitToForm(habit));
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyHabitForm());
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        await updateHabit(editingId, form);
      } else {
        await createHabit(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save habit.");
    } finally {
      setSaving(false);
    }
  }

  async function onArchive(id: string) {
    setError(null);
    try {
      await archiveHabit(id);
      if (editingId === id) {
        resetForm();
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive habit.");
    }
  }

  return (
    <div className="stack">
      <header>
        <p className="eyebrow">Habits</p>
        <h1>Habit library</h1>
        <p className="lede">
          Add a habit once. Cadence decides which days it shows up on Today and in
          the evening survey. You can still log it on an extra day.
        </p>
      </header>

      <section className="panel">
        <h2>{editingId ? "Edit habit" : "New habit"}</h2>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Name
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Meditation"
              required
            />
          </label>

          <div className="form-row">
            <label>
              Check-in
              <select
                value={form.kind}
                onChange={(event) =>
                  setForm({ ...form, kind: event.target.value as HabitFormState["kind"] })
                }
              >
                <option value="boolean">Yes / no</option>
                <option value="time">Time</option>
                <option value="duration">Minutes</option>
                <option value="count">Count</option>
              </select>
            </label>
            <label>
              Cadence
              <select
                value={form.cadence}
                onChange={(event) =>
                  setForm({
                    ...form,
                    cadence: event.target.value as HabitFormState["cadence"],
                  })
                }
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="custom">Custom days</option>
              </select>
            </label>
            <label>
              Time
              <input
                type="time"
                value={form.time}
                onChange={(event) => setForm({ ...form, time: event.target.value })}
              />
            </label>
          </div>

          {form.cadence === "custom" ? (
            <fieldset className="day-picks">
              <legend>Days</legend>
              {weekdayLabels.map((label, day) => (
                <label key={label} className="check">
                  <input
                    type="checkbox"
                    checked={form.days.includes(day)}
                    onChange={(event) => {
                      const days = event.target.checked
                        ? [...form.days, day].sort()
                        : form.days.filter((value) => value !== day);
                      setForm({ ...form, days });
                    }}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          ) : null}

          <label className="check">
            <input
              type="checkbox"
              checked={form.includeInReview}
              onChange={(event) =>
                setForm({ ...form, includeInReview: event.target.checked })
              }
            />
            Include in evening survey
          </label>

          {error ? <p className="error">{error}</p> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add habit"}
            </button>
            {editingId ? (
              <button className="button secondary" type="button" onClick={resetForm}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Active habits</h2>
        <ul className="habit-list">
          {habits.map((habit) => (
            <li key={habit.id}>
              <div>
                <strong>{habit.name}</strong>
                <p>
                  {habitScheduleLabel(habit)}
                  {` · ${habit.kind}`}
                  {habit.includeInReview ? "" : " · Not in evening survey"}
                </p>
              </div>
              <div className="actions">
                <button className="button secondary" type="button" onClick={() => startEdit(habit)}>
                  Edit
                </button>
                <button className="button secondary" type="button" onClick={() => onArchive(habit.id)}>
                  Archive
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
