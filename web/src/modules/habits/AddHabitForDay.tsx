import { useEffect, useState } from "react";
import { fetchHabits } from "../../kernel/api";
import { habitScheduleLabel, isHabitDueOn, type Habit } from "./types";

type AddHabitForDayProps = {
  date: string;
  existingIds: string[];
  onPick: (habit: Habit) => void;
};

export function AddHabitForDay({ date, existingIds, onPick }: AddHabitForDayProps) {
  const [open, setOpen] = useState(false);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setLoading(true);
    fetchHabits()
      .then((payload) => {
        setHabits(payload.habits);
        setError(null);
      })
      .catch(() => setError("Could not load habits."))
      .finally(() => setLoading(false));
  }, [open]);

  const available = habits.filter(
    (habit) => !existingIds.includes(habit.id) && !isHabitDueOn(habit, date),
  );

  return (
    <div className="add-habit-day">
      <button
        className="button secondary"
        type="button"
        onClick={() => setOpen((current) => !current)}
      >
        {open ? "Cancel" : "Add a habit for this day"}
      </button>

      {open ? (
        <div className="add-habit-picker">
          <p className="lede">
            Log a habit that was not scheduled for this day. Cadence stays the same.
          </p>
          {error ? <p className="error">{error}</p> : null}
          {loading ? <p className="empty">Loading habits…</p> : null}
          {!loading && available.length === 0 && !error ? (
            <p className="empty">No unscheduled habits to add for this day.</p>
          ) : null}
          {!loading && available.length > 0 ? (
            <ul className="habit-day-list">
              {available.map((habit) => (
                <li key={habit.id}>
                  <div>
                    <strong>{habit.name}</strong>
                    <p>{habitScheduleLabel(habit)}</p>
                  </div>
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => {
                      onPick(habit);
                      setOpen(false);
                    }}
                  >
                    Add
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
