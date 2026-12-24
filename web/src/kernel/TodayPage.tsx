import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AddHabitForDay } from "../modules/habits/AddHabitForDay";
import { HabitLogModal } from "../modules/habits/HabitLogModal";
import {
  formatHabitValue,
  habitDayLabel,
  type Habit,
  type HabitDayItem,
} from "../modules/habits/types";
import { TaskEditModal } from "../modules/tasks/TaskEditModal";
import { taskMetaLabel, type Task } from "../modules/tasks/types";
import {
  fetchDay,
  habitItems,
  setTaskStatus,
  taskItems,
  todayDate,
  type DayPayload,
} from "./api";

const emptyCopy: Record<string, string> = {
  habits: "No habits are scheduled today.",
  meals: "Breakfast, lunch, and dinner slots will land here.",
  fitness: "A planned run will land here.",
  tasks: "No tasks are dated for today.",
  reading: "Today's reading check will land here.",
};

export function TodayPage() {
  const [day, setDay] = useState<DayPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<HabitDayItem | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const date = todayDate();

  async function load() {
    const payload = await fetchDay(date);
    setDay(payload);
  }

  useEffect(() => {
    load().catch(() => setError("Could not load today. Is the server running?"));
  }, []);

  if (error) {
    return (
      <section className="panel">
        <h1>Today</h1>
        <p className="lede">{error}</p>
      </section>
    );
  }

  if (!day) {
    return (
      <section className="panel">
        <h1>Today</h1>
        <p className="lede">Loading the day…</p>
      </section>
    );
  }

  return (
    <div className="today">
      <header className="today-header">
        <p className="eyebrow">Today</p>
        <h1>{day.label}</h1>
        <p className="lede">
          Plan the day in lanes. The evening survey will close it out.
        </p>
        <div className="actions">
          <Link className="button" to="/review">
            Start evening survey
          </Link>
          {day.pendingReviewDate ? (
            <Link className="button secondary" to={`/review?date=${day.pendingReviewDate}`}>
              Fill yesterday
            </Link>
          ) : null}
        </div>
      </header>

      <div className="lanes">
        {day.lanes.map((lane) => {
          const habits = lane.module === "habits" ? habitItems(lane) : [];
          const tasks = lane.module === "tasks" ? taskItems(lane) : [];
          return (
            <section key={lane.module} className="lane">
              <div className="lane-head">
                <h2>{lane.title}</h2>
                <span>{lane.items.length}</span>
              </div>
              {lane.module === "habits" && habits.length > 0 ? (
                <ul className="habit-day-list">
                  {habits.map((habit: HabitDayItem) => {
                    const result = formatHabitValue(habit);
                    return (
                      <li key={habit.id}>
                        <div>
                          <strong>{habit.name}</strong>
                          <p>{habitDayLabel(habit)}</p>
                        </div>
                        <div className="habit-day-actions">
                          {result ? (
                            <span className="pill done">{result}</span>
                          ) : (
                            <span className="blank-result"> </span>
                          )}
                          <button
                            className="button secondary"
                            type="button"
                            onClick={() => setEditing(habit)}
                          >
                            Edit
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : lane.module === "tasks" && tasks.length > 0 ? (
                <ul className="habit-day-list">
                  {tasks.map((task: Task) => (
                    <li key={task.id}>
                      <div>
                        <strong>{task.title}</strong>
                        <p>{taskMetaLabel(task)}</p>
                        {task.description ? <p>{task.description}</p> : null}
                      </div>
                      <div className="habit-day-actions">
                        {task.status === "done" ? (
                          <span className="pill done">Done</span>
                        ) : (
                          <span className="blank-result"> </span>
                        )}
                        <button
                          className="button secondary"
                          type="button"
                          onClick={() => {
                            setTaskStatus(
                              task.id,
                              task.status === "done" ? "open" : "done",
                              date,
                            )
                              .then(() => load())
                              .catch(() => setError("Could not update task."));
                          }}
                        >
                          {task.status === "done" ? "Reopen" : "Done"}
                        </button>
                        <button
                          className="button secondary"
                          type="button"
                          onClick={() => setEditingTask(task)}
                        >
                          Edit
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : lane.items.length === 0 ? (
                <p className="empty">{emptyCopy[lane.module] ?? "Nothing here yet."}</p>
              ) : null}
              {lane.module === "habits" ? (
                <AddHabitForDay
                  date={date}
                  existingIds={habits.map((habit) => habit.id)}
                  onPick={(habit: Habit) =>
                    setEditing({
                      ...habit,
                      value: null,
                      logged: false,
                      scheduled: false,
                    })
                  }
                />
              ) : null}
            </section>
          );
        })}
      </div>

      {editing ? (
        <HabitLogModal
          habit={editing}
          date={date}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load().catch(() => setError("Could not reload today."));
          }}
        />
      ) : null}

      {editingTask ? (
        <TaskEditModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSaved={() => {
            setEditingTask(null);
            load().catch(() => setError("Could not reload today."));
          }}
        />
      ) : null}
    </div>
  );
}
