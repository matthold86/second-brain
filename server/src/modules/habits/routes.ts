import { Hono } from "hono";
import { isCalendarDate } from "../../kernel/dates.js";
import {
  archiveHabit,
  createHabit,
  getHabit,
  isHabitCadence,
  isHabitKind,
  listHabits,
  saveHabitLog,
  updateHabit,
} from "./store.js";
import type { HabitInput } from "./types.js";

function parseHabitInput(body: unknown): HabitInput | string {
  if (!body || typeof body !== "object") {
    return "Habit payload is required.";
  }

  const input = body as Record<string, unknown>;
  if (typeof input.name !== "string" || input.name.trim() === "") {
    return "Name is required.";
  }
  if (!isHabitKind(input.kind)) {
    return "Kind must be boolean, time, duration, or count.";
  }
  if (!isHabitCadence(input.cadence)) {
    return "Cadence must be daily, weekdays, or custom.";
  }

  const days = Array.isArray(input.days)
    ? input.days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6)
    : [];

  if (input.cadence === "custom" && days.length === 0) {
    return "Custom cadence needs at least one weekday.";
  }

  if (
    input.time != null &&
    input.time !== "" &&
    (typeof input.time !== "string" || !/^\d{2}:\d{2}$/.test(input.time))
  ) {
    return "Time must be HH:MM.";
  }

  return {
    name: input.name,
    kind: input.kind,
    cadence: input.cadence,
    days,
    time: typeof input.time === "string" && input.time !== "" ? input.time : null,
    includeInReview: input.includeInReview !== false,
  };
}

export const habitsRoutes = new Hono();

habitsRoutes.get("/", (c) => {
  const includeArchived = c.req.query("archived") === "1";
  return c.json({ habits: listHabits(includeArchived) });
});

habitsRoutes.post("/", async (c) => {
  const parsed = parseHabitInput(await c.req.json());
  if (typeof parsed === "string") {
    return c.json({ error: parsed }, 400);
  }
  return c.json({ habit: createHabit(parsed) }, 201);
});

habitsRoutes.patch("/:id", async (c) => {
  const parsed = parseHabitInput(await c.req.json());
  if (typeof parsed === "string") {
    return c.json({ error: parsed }, 400);
  }
  const habit = updateHabit(c.req.param("id"), parsed);
  if (!habit) {
    return c.json({ error: "Habit not found." }, 404);
  }
  return c.json({ habit });
});

habitsRoutes.put("/:id/logs/:date", async (c) => {
  const date = c.req.param("date");
  if (!isCalendarDate(date)) {
    return c.json({ error: "Date must be YYYY-MM-DD." }, 400);
  }

  const body = (await c.req.json()) as { value?: unknown };
  try {
    const habit = saveHabitLog(
      c.req.param("id"),
      date,
      (body.value ?? null) as string | boolean | number | null,
    );
    return c.json({ habit });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save habit.";
    const status = message === "Habit is not due on this date." ? 404 : 400;
    return c.json({ error: message }, status);
  }
});

habitsRoutes.post("/:id/archive", (c) => {
  const habit = archiveHabit(c.req.param("id"));
  if (!habit) {
    return c.json({ error: "Habit not found." }, 404);
  }
  return c.json({ habit });
});

habitsRoutes.get("/:id", (c) => {
  const habit = getHabit(c.req.param("id"));
  if (!habit) {
    return c.json({ error: "Habit not found." }, 404);
  }
  return c.json({ habit });
});
