import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AddHabitForDay } from "../modules/habits/AddHabitForDay";
import {
  habitDayLabel,
  type Habit,
  type HabitDayItem,
} from "../modules/habits/types";
import { mealSlotLabel, type MealAdherence, type MealPlanEntry } from "../modules/meals/types";
import { isTaskOverdue, taskDueLabel, type Task } from "../modules/tasks/types";
import {
  fetchReview,
  habitPrompts,
  mealPrompts,
  saveReview,
  taskPrompts,
  todayDate,
  type ReviewPayload,
} from "./api";

type AnswerMap = Record<string, string>;
type TaskAnswerMap = Record<string, boolean>;
type MealAnswer = {
  adherence: MealAdherence | "";
  deviationNote: string;
};
type MealAnswerMap = Record<string, MealAnswer>;

function initialAnswers(prompts: HabitDayItem[]): AnswerMap {
  return Object.fromEntries(
    prompts.map((habit) => [habit.id, habit.value ?? ""]),
  );
}

function initialTaskAnswers(prompts: Task[]): TaskAnswerMap {
  return Object.fromEntries(prompts.map((task) => [task.id, task.status === "done"]));
}

function initialMealAnswers(prompts: MealPlanEntry[]): MealAnswerMap {
  return Object.fromEntries(
    prompts.map((item) => [
      item.id,
      {
        adherence: item.adherence ?? "",
        deviationNote: item.deviationNote ?? "",
      },
    ]),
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
  const [taskAnswers, setTaskAnswers] = useState<TaskAnswerMap>({});
  const [mealAnswers, setMealAnswers] = useState<MealAnswerMap>({});
  const [extras, setExtras] = useState<HabitDayItem[]>([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function loadReview() {
    const payload = await fetchReview(date);
    const habits = habitPrompts(
      payload.sections.find((section) => section.module === "habits"),
    );
    const tasks = taskPrompts(
      payload.sections.find((section) => section.module === "tasks"),
    );
    const meals = mealPrompts(
      payload.sections.find((section) => section.module === "meals"),
    );
    setReview(payload);
    setAnswers(initialAnswers(habits));
    setTaskAnswers(initialTaskAnswers(tasks));
    setMealAnswers(initialMealAnswers(meals));
    setExtras([]);
    setDone(false);
    setStep(0);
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
  const tasks = useMemo(
    () => taskPrompts(review?.sections.find((section) => section.module === "tasks")),
    [review],
  );
  const meals = useMemo(
    () => mealPrompts(review?.sections.find((section) => section.module === "meals")),
    [review],
  );
  const steps = [
    { id: "habits", title: "Habits" },
    ...(meals.length > 0 ? [{ id: "meals", title: "Food" }] : []),
    ...(tasks.length > 0 ? [{ id: "tasks", title: "Tasks" }] : []),
  ];
  const current = steps[Math.min(step, steps.length - 1)];

  function setAnswer(id: string, value: string) {
    setAnswers((currentAnswers) => ({ ...currentAnswers, [id]: value }));
  }

  function addExtra(habit: Habit) {
    setExtras((currentExtras) =>
      currentExtras.some((item) => item.id === habit.id)
        ? currentExtras
        : [...currentExtras, extraDayItem(habit)],
    );
    setAnswers((currentAnswers) => ({
      ...currentAnswers,
      [habit.id]: currentAnswers[habit.id] ?? "",
    }));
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
        meals: meals.map((item) => ({
          planId: item.id,
          adherence: mealAnswers[item.id]?.adherence || null,
          deviationNote: mealAnswers[item.id]?.deviationNote || null,
        })),
        tasks: tasks.map((task) => ({
          taskId: task.id,
          done: Boolean(taskAnswers[task.id]),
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
        {steps.length > 1 ? `Step ${step + 1} of ${steps.length}: ${current.title}. ` : ""}
        {current.id === "tasks"
          ? "Check off anything you finished. Inbox tasks stay until you close them."
          : current.id === "meals"
            ? "Mark whether you stuck to each planned meal. If you ate something else, add a short note."
            : habits.length === 0
              ? "No habit questions are scheduled for this day. You can still add a habit you did."
              : "Leave anything blank if it is not done yet."}
      </p>

      <form className="form" onSubmit={onSubmit}>
        {current.id === "habits"
          ? habits.map((habit) => (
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
            ))
          : current.id === "meals"
            ? meals.map((item) => {
                const answer = mealAnswers[item.id] ?? { adherence: "", deviationNote: "" };
                return (
                  <div key={item.id} className="survey-item">
                    <div>
                      <strong>{mealSlotLabel(item.slot)}</strong>
                      <p>{item.meal.name}</p>
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        className={answer.adherence === "followed" ? "button" : "button secondary"}
                        onClick={() =>
                          setMealAnswers((currentAnswers) => ({
                            ...currentAnswers,
                            [item.id]: { ...answer, adherence: "followed", deviationNote: "" },
                          }))
                        }
                      >
                        Followed
                      </button>
                      <button
                        type="button"
                        className={answer.adherence === "deviated" ? "button" : "button secondary"}
                        onClick={() =>
                          setMealAnswers((currentAnswers) => ({
                            ...currentAnswers,
                            [item.id]: { ...answer, adherence: "deviated" },
                          }))
                        }
                      >
                        Deviated
                      </button>
                      <button
                        type="button"
                        className={answer.adherence === "" ? "button" : "button secondary"}
                        onClick={() =>
                          setMealAnswers((currentAnswers) => ({
                            ...currentAnswers,
                            [item.id]: { adherence: "", deviationNote: "" },
                          }))
                        }
                      >
                        Blank
                      </button>
                    </div>
                    {answer.adherence === "deviated" ? (
                      <input
                        value={answer.deviationNote}
                        onChange={(event) =>
                          setMealAnswers((currentAnswers) => ({
                            ...currentAnswers,
                            [item.id]: { ...answer, deviationNote: event.target.value },
                          }))
                        }
                        placeholder="DoorDash, ate out, something else"
                      />
                    ) : null}
                  </div>
                );
              })
            : tasks.map((task) => (
              <label key={task.id} className="check survey-check">
                <input
                  type="checkbox"
                  checked={Boolean(taskAnswers[task.id])}
                  onChange={(event) =>
                    setTaskAnswers((currentAnswers) => ({
                      ...currentAnswers,
                      [task.id]: event.target.checked,
                    }))
                  }
                />
                <span>
                  <strong>{task.title}</strong>
                  <p className={isTaskOverdue(task, date) ? "task-due overdue" : "task-due"}>
                    {taskDueLabel(task, date)}
                  </p>
                </span>
              </label>
            ))}

        {current.id === "habits" ? (
          <AddHabitForDay
            date={date}
            existingIds={prompts.map((habit) => habit.id)}
            onPick={addExtra}
          />
        ) : null}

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
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving…" : step < steps.length - 1 ? "Continue" : "Submit"}
          </button>
          {cancelButton}
        </div>
      </form>
    </section>
  );
}
