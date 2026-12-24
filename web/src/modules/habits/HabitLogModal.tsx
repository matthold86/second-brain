import { FormEvent, useState } from "react";
import { saveHabitLog } from "../../kernel/api";
import { formatClockTime, type HabitDayItem } from "./types";

type HabitLogModalProps = {
  habit: HabitDayItem;
  date: string;
  onClose: () => void;
  onSaved: () => void;
};

export function HabitLogModal({ habit, date, onClose, onSaved }: HabitLogModalProps) {
  const [value, setValue] = useState(habit.value ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function persist(nextValue: string | boolean | null) {
    setSaving(true);
    setError(null);
    try {
      await saveHabitLog(habit.id, date, nextValue);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save habit.");
    } finally {
      setSaving(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (habit.kind === "boolean") {
      await persist(value === "" ? null : value === "true");
      return;
    }
    await persist(value === "" ? null : value);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-labelledby="habit-log-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Today</p>
        <h2 id="habit-log-title">{habit.name}</h2>
        <p className="lede">
          {habit.time ? `Scheduled ${formatClockTime(habit.time)}` : "No scheduled time"}
        </p>

        <form className="form" onSubmit={onSubmit}>
          {habit.kind === "boolean" ? (
            <div className="actions">
              <button
                type="button"
                className={value === "true" ? "button" : "button secondary"}
                onClick={() => setValue("true")}
              >
                Yes
              </button>
              <button
                type="button"
                className={value === "false" ? "button" : "button secondary"}
                onClick={() => setValue("false")}
              >
                No
              </button>
              <button
                type="button"
                className={value === "" ? "button" : "button secondary"}
                onClick={() => setValue("")}
              >
                Blank
              </button>
            </div>
          ) : (
            <label>
              Result
              <span className={habit.kind === "duration" ? "input-with-unit" : undefined}>
                <input
                  type={habit.kind === "time" ? "time" : "number"}
                  min={habit.kind === "time" ? undefined : 0}
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                />
                {habit.kind === "duration" ? <span>min</span> : null}
              </span>
            </label>
          )}

          {error ? <p className="error">{error}</p> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={saving}
              onClick={() => persist(null)}
            >
              Clear
            </button>
            <button className="button secondary" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
