import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AddHabitForDay } from "../modules/habits/AddHabitForDay";
import {
  habitDayLabel,
  type Habit,
  type HabitDayItem,
} from "../modules/habits/types";
import {
  fetchReview,
  habitPrompts,
  saveReview,
  todayDate,
  type ReviewPayload,
} from "./api";

type AnswerMap = Record<string, string>;

function initialAnswers(prompts: HabitDayItem[]): AnswerMap {
  return Object.fromEntries(
    prompts.map((habit) => [habit.id, habit.value ?? ""]),
  );
}

function extraDayItem(habit: Habit): HabitDayItem {
  return {
    ...habit,
    value: null,
    logged: false,
    scheduled: false,
  };
}

export function ReviewPage() {
  const [params] = useSearchParams();
  const date = params.get("date") || todayDate();
  const [review, setReview] = useState<ReviewPayload | null>(null);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [extras, setExtras] = useState<HabitDayItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function loadReview() {
    const payload = await fetchReview(date);
    const habits = habitPrompts(
      payload.sections.find((section) => section.module === "habits"),
    );
    setReview(payload);
    setAnswers(initialAnswers(habits));
    setExtras([]);
    setDone(false);
  }

  useEffect(() => {
    loadReview().catch(() => setError("Could not load the survey."));
  }, [date]);

  const serverPrompts = useMemo(
    () =>
      habitPrompts(review?.sections.find((section) => section.module === "habits")),
    [review],
  );
  const prompts = useMemo(() => {
    const seen = new Set(serverPrompts.map((habit) => habit.id));
    return [...serverPrompts, ...extras.filter((habit) => !seen.has(habit.id))];
  }, [serverPrompts, extras]);
  const timeHabits = prompts.filter((habit) => habit.kind === "time");
  const otherHabits = prompts.filter((habit) => habit.kind !== "time");
  const habits = [...timeHabits, ...otherHabits];

  function setAnswer(id: string, value: string) {
    setAnswers((current) => ({ ...current, [id]: value }));
  }

  function addExtra(habit: Habit) {
    setExtras((current) =>
      current.some((item) => item.id === habit.id)
        ? current
        : [...current, extraDayItem(habit)],
    );
    setAnswers((current) => ({ ...current, [habit.id]: current[habit.id] ?? "" }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveReview(date, {
        habits: prompts.map((habit) => ({
          habitId: habit.id,
          value:
            answers[habit.id] === ""
              ? null
              : habit.kind === "boolean"
                ? answers[habit.id] === "true"
                : answers[habit.id],
        })),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the survey.");
    } finally {
      setSaving(false);
    }
  }

  const cancelButton = (
    <Link className="button secondary" to="/">
      Cancel
    </Link>
  );

  if (error && !review) {
    return (
      <section className="panel">
        <h1>Evening survey</h1>
        <p className="lede">{error}</p>
        <div className="actions">{cancelButton}</div>
      </section>
    );
  }

  if (!review) {
    return (
      <section className="panel">
        <h1>Evening survey</h1>
        <p className="lede">Loading…</p>
        <div className="actions">{cancelButton}</div>
      </section>
    );
  }

  if (done) {
    return (
      <section className="panel">
        <p className="eyebrow">Evening survey</p>
        <h1>{review.label}</h1>
        <p className="lede">Saved. Today is updated with these answers.</p>
        <div className="actions">
          <Link className="button" to="/">
            Back to Today
          </Link>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              loadReview().catch(() => setError("Could not reload the survey."));
            }}
          >
            Edit answers
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <p className="eyebrow">Evening survey</p>
      <h1>{review.label}</h1>
      <p className="lede">
        {habits.length === 0
          ? "No habit questions are scheduled for this day. You can still add a habit you did."
          : "Leave anything blank if it is not done yet."}
      </p>

      <form className="form" onSubmit={onSubmit}>
        {habits.map((habit) => (
          <div key={habit.id} className="survey-item">
            <div>
              <strong>{habit.name}</strong>
              {!habit.scheduled ? <p>{habitDayLabel(habit)}</p> : null}
            </div>
            {habit.kind === "boolean" ? (
              <div className="actions">
                <button
                  type="button"
                  className={answers[habit.id] === "true" ? "button" : "button secondary"}
                  onClick={() => setAnswer(habit.id, "true")}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={answers[habit.id] === "false" ? "button" : "button secondary"}
                  onClick={() => setAnswer(habit.id, "false")}
                >
                  No
                </button>
                <button
                  type="button"
                  className={answers[habit.id] === "" ? "button" : "button secondary"}
                  onClick={() => setAnswer(habit.id, "")}
                >
                  Blank
                </button>
              </div>
            ) : (
              <span className={habit.kind === "duration" ? "input-with-unit" : undefined}>
                <input
                  type={habit.kind === "time" ? "time" : "number"}
                  min={habit.kind === "time" ? undefined : 0}
                  value={answers[habit.id] ?? ""}
                  onChange={(event) => setAnswer(habit.id, event.target.value)}
                />
                {habit.kind === "duration" ? <span>min</span> : null}
              </span>
            )}
          </div>
        ))}

        <AddHabitForDay
          date={date}
          existingIds={prompts.map((habit) => habit.id)}
          onPick={addExtra}
        />

        {error ? <p className="error">{error}</p> : null}

        <div className="actions">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Submit"}
          </button>
          {cancelButton}
        </div>
      </form>
    </section>
  );
}
