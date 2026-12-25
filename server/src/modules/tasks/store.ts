import { randomUUID } from "node:crypto";
import { sqlite } from "../../kernel/db.js";
import { isCalendarDate } from "../../kernel/dates.js";
import type { TaskInput, TaskRecord, TaskReviewAnswer, TaskStatus } from "./types.js";
import { taskStatuses } from "./types.js";

type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  due_date: string | null;
  status: TaskStatus;
  completed_on: string | null;
  sort_order: number;
  created_at: string;
};

function mapTask(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    dueDate: row.due_date,
    status: row.status,
    completedOn: row.completed_on,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

function cleanOptionalText(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && taskStatuses.includes(value as TaskStatus);
}

export function listTasks(): TaskRecord[] {
  const rows = sqlite
    .prepare(
      `SELECT * FROM tasks
       ORDER BY
         CASE WHEN due_date IS NULL THEN 1 ELSE 0 END,
         due_date ASC,
         sort_order ASC,
         created_at ASC`,
    )
    .all() as TaskRow[];
  return rows.map(mapTask);
}

export function getTask(id: string): TaskRecord | null {
  const row = sqlite.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as
    | TaskRow
    | undefined;
  return row ? mapTask(row) : null;
}

function openTaskRank(task: TaskRecord, date: string): number {
  if (task.dueDate == null) {
    return 3;
  }
  if (task.dueDate < date) {
    return 0;
  }
  if (task.dueDate === date) {
    return 1;
  }
  return 2;
}

function compareTasksForDay(left: TaskRecord, right: TaskRecord, date: string): number {
  const leftDone = left.status === "done" ? 1 : 0;
  const rightDone = right.status === "done" ? 1 : 0;
  if (leftDone !== rightDone) {
    return leftDone - rightDone;
  }

  if (left.status === "open") {
    const rankDiff = openTaskRank(left, date) - openTaskRank(right, date);
    if (rankDiff !== 0) {
      return rankDiff;
    }
  }

  if (left.dueDate && right.dueDate && left.dueDate !== right.dueDate) {
    return left.dueDate.localeCompare(right.dueDate);
  }
  if (left.sortOrder !== right.sortOrder) {
    return left.sortOrder - right.sortOrder;
  }
  return left.createdAt.localeCompare(right.createdAt);
}

export function tasksForDate(date: string): TaskRecord[] {
  return listTasks()
    .filter((task) => task.status === "open" || task.completedOn === date)
    .sort((left, right) => compareTasksForDay(left, right, date));
}

export function tasksForReview(date: string): TaskRecord[] {
  return tasksForDate(date);
}

function nextSortOrder(): number {
  const row = sqlite.prepare("SELECT COALESCE(MAX(sort_order), 0) AS max FROM tasks").get() as {
    max: number;
  };
  return row.max + 1;
}

function cleanDueDate(value: string | null | undefined): string | null {
  if (value == null || value === "") {
    return null;
  }
  if (!isCalendarDate(value)) {
    throw new Error("Due date must be YYYY-MM-DD.");
  }
  return value;
}

export function createTask(input: TaskInput): TaskRecord {
  const title = input.title.trim();
  if (title === "") {
    throw new Error("Title is required.");
  }

  const id = randomUUID();
  sqlite
    .prepare(
      `INSERT INTO tasks (
        id, title, description, location, due_date, status, completed_on, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, 'open', NULL, ?, ?)`,
    )
    .run(
      id,
      title,
      cleanOptionalText(input.description),
      cleanOptionalText(input.location),
      cleanDueDate(input.dueDate),
      nextSortOrder(),
      new Date().toISOString(),
    );

  return getTask(id)!;
}

export function updateTask(
  id: string,
  input: TaskInput & { status?: TaskStatus; completedOn?: string | null },
): TaskRecord | null {
  const existing = getTask(id);
  if (!existing) {
    return null;
  }

  const title = input.title.trim();
  if (title === "") {
    throw new Error("Title is required.");
  }

  const status = input.status ?? existing.status;
  if (!isTaskStatus(status)) {
    throw new Error("Status must be open or done.");
  }

  const completedOn =
    status === "done" ? (input.completedOn ?? existing.completedOn) : null;

  sqlite
    .prepare(
      `UPDATE tasks
       SET title = ?, description = ?, location = ?, due_date = ?, status = ?, completed_on = ?
       WHERE id = ?`,
    )
    .run(
      title,
      input.description === undefined
        ? existing.description
        : cleanOptionalText(input.description),
      input.location === undefined ? existing.location : cleanOptionalText(input.location),
      cleanDueDate(input.dueDate),
      status,
      completedOn,
      id,
    );

  return getTask(id);
}

export function setTaskStatus(id: string, status: TaskStatus, date: string): TaskRecord | null {
  const existing = getTask(id);
  if (!existing) {
    return null;
  }
  if (!isCalendarDate(date)) {
    throw new Error("Date must be YYYY-MM-DD.");
  }

  sqlite
    .prepare(
      `UPDATE tasks
       SET status = ?, completed_on = ?
       WHERE id = ?`,
    )
    .run(status, status === "done" ? date : null, id);

  return getTask(id);
}

export function deleteTask(id: string): boolean {
  const result = sqlite.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  return result.changes > 0;
}

export function saveTaskAnswers(date: string, answers: TaskReviewAnswer[]) {
  const allowed = new Map(tasksForReview(date).map((task) => [task.id, task]));

  for (const answer of answers) {
    const task = allowed.get(answer.taskId);
    if (!task) {
      continue;
    }
    const status: TaskStatus = answer.done ? "done" : "open";
    if (task.status === status && (status === "open" || task.completedOn === date)) {
      continue;
    }
    setTaskStatus(task.id, status, date);
  }
}
