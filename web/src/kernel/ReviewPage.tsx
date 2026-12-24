import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { HabitDayItem } from "../modules/habits/types";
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

export function ReviewPage() {
  const [params] = useSearchParams();
  const date = params.get("date") || todayDate();
  const [review, setReview] = useState<ReviewPayload | null>(null);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetchReview(date)
      .then((payload) => {
        setReview(payload);
        const habits = habitPrompts(
          payload.sections.find((section) => section.module === "habits"),
        );
        setAnswers(initialAnswers(habits));
        setDone(false);
        setStep(0);
      })
      .catch(() => setError("Could not load the survey."));
  }, [date]);

  const prompts = useMemo(
    () =>
      habitPrompts(review?.sections.find((section) => section.module === "habits")),
    [review],
  );
  const timeHabits = prompts.filter((habit) => habit.kind === "time");
  const otherHabits = prompts.filter((habit) => habit.kind !== "time");
  const steps = [
    ...(timeHabits.length > 0 ? [{ id: "times", title: "Times", habits: timeHabits }] : []),
    ...(otherHabits.length > 0
      ? [{ id: "habits", title: "Habits", habits: otherHabits }]
      : []),
  ];

  function setAnswer(id: string, value: string) {
    setAnswers((current) => ({ ...current, [id]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step < steps.length - 1) {
      setError(null);
      setStep(step + 1);
      return;
    }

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

  if (error && !review) {
    return (
      <section className="panel">
        <h1>Evening survey</h1>
        <p className="lede">{error}</p>
      </section>
    );
  }

  if (!review) {
    return (
      <section className="panel">
        <h1>Evening survey</h1>
        <p className="lede">Loading…</p>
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
              setDone(false);
              setStep(0);
            }}
          >
            Edit answers
          </button>
        </div>
      </section>
    );
  }

  const current = steps[step];

  return (
    <section className="panel">
      <p className="eyebrow">Evening survey</p>
      <h1>{review.label}</h1>
      <p className="lede">
        {steps.length === 0
          ? "No habit questions are due for this day."
          : `Step ${step + 1} of ${steps.length}: ${current?.title}. Leave anything blank if it is not done yet.`}
      </p>

      <form className="form" onSubmit={onSubmit}>
        {current?.habits.map((habit) => (
          <div key={habit.id} className="survey-item">
            <strong>{habit.name}</strong>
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

        {error ? <p className="error">{error}</p> : null}

        <div className="actions">
          {step > 0 ? (
            <button
              className="button secondary"
              type="button"
              onClick={() => {
                setError(null);
                setStep(step - 1);
              }}
            >
              Back
            </button>
          ) : null}
          <button className="button" type="submit" disabled={saving || steps.length === 0}>
            {saving ? "Saving…" : step < steps.length - 1 ? "Continue" : "Submit"}
          </button>
        </div>
      </form>
    </section>
  );
}
