import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatHabitValue, type HabitDayItem } from "../modules/habits/types";
import { fetchDay, habitItems, todayDate, type DayPayload } from "./api";

const emptyCopy: Record<string, string> = {
  habits: "No habits are due today.",
  meals: "Breakfast, lunch, and dinner slots will land here.",
  fitness: "A planned run will land here.",
  tasks: "Dated tasks will land here.",
  reading: "Today's reading check will land here.",
};

export function TodayPage() {
  const [day, setDay] = useState<DayPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDay(todayDate())
      .then(setDay)
      .catch(() => setError("Could not load today. Is the server running?"));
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
          return (
            <section key={lane.module} className="lane">
              <div className="lane-head">
                <h2>{lane.title}</h2>
                <span>{lane.items.length}</span>
              </div>
              {lane.module === "habits" && habits.length > 0 ? (
                <ul className="habit-day-list">
                  {habits.map((habit: HabitDayItem) => (
                    <li key={habit.id}>
                      <div>
                        <strong>{habit.name}</strong>
                        <p>{habit.time ? habit.time : "Anytime"}</p>
                      </div>
                      <span className={habit.logged ? "pill done" : "pill"}>
                        {formatHabitValue(habit)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : lane.items.length === 0 ? (
                <p className="empty">{emptyCopy[lane.module] ?? "Nothing here yet."}</p>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
