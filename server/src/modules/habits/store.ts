import { randomUUID } from "node:crypto";
import { sqlite } from "../../kernel/db.js";
import { weekdayIndex } from "../../kernel/dates.js";
import type {
  HabitCadence,
  HabitDayItem,
  HabitInput,
  HabitKind,
  HabitRecord,
  HabitReviewAnswer,
} from "./types.js";
import { habitCadences, habitKinds } from "./types.js";

type HabitRow = {
  id: string;
  name: string;
  kind: HabitKind;
  cadence: HabitCadence;
  days: string;
  time: string | null;
  include_in_review: number;
  archived: number;
  sort_order: number;
};

function parseDays(value: string): number[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6)
      : [];
  } catch {
    return [];
  }
}

function mapHabit(row: HabitRow): HabitRecord {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    cadence: row.cadence,
    days: parseDays(row.days),
    time: row.time,
    includeInReview: Boolean(row.include_in_review),
    archived: Boolean(row.archived),
    sortOrder: row.sort_order,
  };
}

export function isHabitKind(value: unknown): value is HabitKind {
  return typeof value === "string" && habitKinds.includes(value as HabitKind);
}

export function isHabitCadence(value: unknown): value is HabitCadence {
  return typeof value === "string" && habitCadences.includes(value as HabitCadence);
}

export function isDueOn(habit: HabitRecord, date: string): boolean {
  if (habit.archived) {
    return false;
  }
  if (habit.cadence === "daily") {
    return true;
  }
  const weekday = weekdayIndex(date);
  if (habit.cadence === "weekdays") {
    return weekday >= 1 && weekday <= 5;
  }
  return habit.days.includes(weekday);
}

export function listHabits(includeArchived = false): HabitRecord[] {
  const rows = sqlite
    .prepare(
      `SELECT * FROM habits
       ${includeArchived ? "" : "WHERE archived = 0"}
       ORDER BY sort_order ASC, name ASC`,
    )
    .all() as HabitRow[];
  return rows.map(mapHabit);
}

export function getHabit(id: string): HabitRecord | null {
  const row = sqlite.prepare("SELECT * FROM habits WHERE id = ?").get(id) as
    | HabitRow
    | undefined;
  return row ? mapHabit(row) : null;
}

function logValue(habitId: string, date: string): string | null {
  const row = sqlite
    .prepare("SELECT value FROM habit_logs WHERE habit_id = ? AND date = ?")
    .get(habitId, date) as { value: string } | undefined;
  return row?.value ?? null;
}

function habitDayItem(habit: HabitRecord, date: string): HabitDayItem {
  const value = logValue(habit.id, date);
  return {
    ...habit,
    value,
    logged: value !== null,
    scheduled: isDueOn(habit, date),
  };
}

export function habitsForDate(date: string): HabitDayItem[] {
  return listHabits()
    .filter((habit) => isDueOn(habit, date) || logValue(habit.id, date) !== null)
    .map((habit) => habitDayItem(habit, date));
}

export function createHabit(input: HabitInput): HabitRecord {
  const id = randomUUID();
  const sortOrder =
    (
      sqlite.prepare("SELECT COALESCE(MAX(sort_order), 0) AS max FROM habits").get() as {
        max: number;
      }
    ).max + 1;

  sqlite
    .prepare(
      `INSERT INTO habits (
        id, name, kind, cadence, days, time, include_in_review, archived, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .run(
      id,
      input.name.trim(),
      input.kind,
      input.cadence,
      JSON.stringify(input.cadence === "custom" ? input.days ?? [] : []),
      input.time || null,
      input.includeInReview === false ? 0 : 1,
      sortOrder,
      new Date().toISOString(),
    );

  return getHabit(id)!;
}

export function updateHabit(id: string, input: HabitInput): HabitRecord | null {
  const existing = getHabit(id);
  if (!existing) {
    return null;
  }

  sqlite
    .prepare(
      `UPDATE habits
       SET name = ?, kind = ?, cadence = ?, days = ?, time = ?, include_in_review = ?
       WHERE id = ?`,
    )
    .run(
      input.name.trim(),
      input.kind,
      input.cadence,
      JSON.stringify(input.cadence === "custom" ? input.days ?? [] : []),
      input.time || null,
      input.includeInReview === false ? 0 : 1,
      id,
    );

  return getHabit(id);
}

export function archiveHabit(id: string): HabitRecord | null {
  const existing = getHabit(id);
  if (!existing) {
    return null;
  }
  sqlite.prepare("UPDATE habits SET archived = 1 WHERE id = ?").run(id);
  return getHabit(id);
}

function isBlankAnswer(value: HabitReviewAnswer["value"]): boolean {
  return value == null || value === "";
}

function normalizeAnswer(habit: HabitRecord, value: HabitReviewAnswer["value"]): string {
  if (habit.kind === "boolean") {
    if (value === true || value === "true" || value === "yes") {
      return "true";
    }
    if (value === false || value === "false" || value === "no") {
      return "false";
    }
    throw new Error(`${habit.name} needs a yes or no.`);
  }

  if (habit.kind === "time") {
    if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) {
      throw new Error(`${habit.name} needs a time like 07:00.`);
    }
    return value;
  }

  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new Error(`${habit.name} needs a number.`);
  }
  return String(numeric);
}

function clearHabitLog(habitId: string, date: string) {
  sqlite.prepare("DELETE FROM habit_logs WHERE habit_id = ? AND date = ?").run(habitId, date);
}

function upsertHabitLog(habitId: string, date: string, value: string) {
  sqlite
    .prepare(
      `INSERT INTO habit_logs (id, habit_id, date, value)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(habit_id, date) DO UPDATE SET value = excluded.value`,
    )
    .run(randomUUID(), habitId, date, value);
}

export function saveHabitLog(
  habitId: string,
  date: string,
  value: HabitReviewAnswer["value"],
): HabitDayItem {
  const habit = getHabit(habitId);
  if (!habit || habit.archived) {
    throw new Error("Habit not found.");
  }

  if (isBlankAnswer(value)) {
    clearHabitLog(habitId, date);
  } else {
    upsertHabitLog(habitId, date, normalizeAnswer(habit, value));
  }

  return habitDayItem(habit, date);
}

export function saveHabitAnswers(date: string, answers: HabitReviewAnswer[]) {
  const active = new Map(listHabits().map((habit) => [habit.id, habit]));

  for (const answer of answers) {
    const habit = active.get(answer.habitId);
    if (!habit) {
      continue;
    }

    const scheduled = isDueOn(habit, date);
    if (scheduled && !habit.includeInReview) {
      continue;
    }

    if (isBlankAnswer(answer.value)) {
      clearHabitLog(habit.id, date);
      continue;
    }
    upsertHabitLog(habit.id, date, normalizeAnswer(habit, answer.value));
  }
}

export function seedDefaultHabits() {
  const count = sqlite.prepare("SELECT COUNT(*) AS count FROM habits").get() as {
    count: number;
  };
  if (count.count > 0) {
    return;
  }

  createHabit({
    name: "Wake time",
    kind: "time",
    cadence: "daily",
    includeInReview: true,
  });
  createHabit({
    name: "Bed time",
    kind: "time",
    cadence: "daily",
    includeInReview: true,
  });
  createHabit({
    name: "Yoga / stretching",
    kind: "boolean",
    cadence: "daily",
    includeInReview: true,
  });
}
