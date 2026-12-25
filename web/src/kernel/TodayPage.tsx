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
import { TaskCreateModal } from "../modules/tasks/TaskCreateModal";
import { TaskEditModal } from "../modules/tasks/TaskEditModal";
import { isTaskOverdue, taskTodayDueLabel, type Task } from "../modules/tasks/types";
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
  tasks: "No open tasks.",
  reading: "Today's reading check will land here.",
};

export function TodayPage() {
  const [day, setDay] = useState<DayPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<HabitDayItem | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingTask, setCreatingTask] = useState(false);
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
          const openTasks = tasks.filter((task) => task.status === "open");
          const completedToday = tasks.filter(
            (task) => task.status === "done" && task.completedOn === date,
          );
          return (
            <section
              key={lane.module}
              className={lane.module === "tasks" ? "lane span-all" : "lane"}
            >
              <div className="lane-head">
                <h2>{lane.title}</h2>
                {lane.module === "tasks" ? (
                  <div className="lane-head-actions">
                    <span>{openTasks.length}</span>
                    <button
                      className="button secondary"
                      type="button"
                      onClick={() => setCreatingTask(true)}
                    >
                      New Task
                    </button>
                  </div>
                ) : (
                  <span>{lane.items.length}</span>
                )}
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
              ) : lane.module === "tasks" ? (
                <div className="task-board">
                  <div className="task-section">
                    <h3>Open Tasks</h3>
                    {openTasks.length > 0 ? (
                      <ul className="habit-day-list">
                        {openTasks.map((task: Task) => (
                          <li key={task.id}>
                            <div>
                              <strong>{task.title}</strong>
                              <p className={isTaskOverdue(task, date) ? "task-due overdue" : "task-due"}>
                                {taskTodayDueLabel(task, date)}
                              </p>
                            </div>
                            <div className="habit-day-actions">
                              <button
                                className="button secondary"
                                type="button"
                                onClick={() => {
                                  setTaskStatus(task.id, "done", date)
                                    .then(() => load())
                                    .catch(() => setError("Could not update task."));
                                }}
                              >
                                Done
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
                    ) : (
                      <p className="empty">No open tasks.</p>
                    )}
                  </div>
                  <div className="task-section">
                    <h3>Daily Completion</h3>
                    {completedToday.length > 0 ? (
                      <ul className="habit-day-list">
                        {completedToday.map((task: Task) => (
                          <li key={task.id}>
                            <div>
                              <strong>{task.title}</strong>
                              <p className="task-due">{taskTodayDueLabel(task, date)}</p>
                            </div>
                            <div className="habit-day-actions">
                              <button
                                className="button secondary"
                                type="button"
                                onClick={() => {
                                  setTaskStatus(task.id, "open", date)
                                    .then(() => load())
                                    .catch(() => setError("Could not update task."));
                                }}
                              >
                                Reopen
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
                    ) : (
                      <p className="empty">Nothing completed today.</p>
                    )}
                  </div>
                </div>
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

      {creatingTask ? (
        <TaskCreateModal
          date={date}
          onClose={() => setCreatingTask(false)}
          onSaved={() => {
            setCreatingTask(false);
            load().catch(() => setError("Could not reload today."));
          }}
        />
      ) : null}
    </div>
  );
}
