import { Hono } from "hono";
import { isCalendarDate, todayDate } from "../../kernel/dates.js";
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  setTaskStatus,
  updateTask,
} from "./store.js";
import { taskStatuses, type TaskStatus } from "./types.js";

function parseDueDate(value: unknown): string | null | string {
  if (value == null || value === "") {
    return null;
  }
  if (typeof value !== "string" || !isCalendarDate(value)) {
    return "Due date must be YYYY-MM-DD.";
  }
  return value;
}

export const tasksRoutes = new Hono();

tasksRoutes.get("/", (c) => {
  return c.json({ tasks: listTasks() });
});

tasksRoutes.post("/", async (c) => {
  const body = (await c.req.json()) as {
    title?: unknown;
    description?: unknown;
    location?: unknown;
    dueDate?: unknown;
  };
  if (typeof body.title !== "string" || body.title.trim() === "") {
    return c.json({ error: "Title is required." }, 400);
  }
  if (body.description != null && typeof body.description !== "string") {
    return c.json({ error: "Description must be text." }, 400);
  }
  if (body.location != null && typeof body.location !== "string") {
    return c.json({ error: "Location must be text." }, 400);
  }
  const dueDate = parseDueDate(body.dueDate);
  if (typeof dueDate === "string" && dueDate.startsWith("Due date")) {
    return c.json({ error: dueDate }, 400);
  }

  try {
    return c.json(
      {
        task: createTask({
          title: body.title,
          description: typeof body.description === "string" ? body.description : null,
          location: typeof body.location === "string" ? body.location : null,
          dueDate,
        }),
      },
      201,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create task.";
    return c.json({ error: message }, 400);
  }
});

tasksRoutes.patch("/:id", async (c) => {
  const body = (await c.req.json()) as {
    title?: unknown;
    description?: unknown;
    location?: unknown;
    dueDate?: unknown;
    status?: unknown;
  };
  const existing = getTask(c.req.param("id"));
  if (!existing) {
    return c.json({ error: "Task not found." }, 404);
  }
  if (body.title != null && (typeof body.title !== "string" || body.title.trim() === "")) {
    return c.json({ error: "Title is required." }, 400);
  }
  if (body.description != null && typeof body.description !== "string") {
    return c.json({ error: "Description must be text." }, 400);
  }
  if (body.location != null && typeof body.location !== "string") {
    return c.json({ error: "Location must be text." }, 400);
  }
  if (body.status != null && !taskStatuses.includes(body.status as TaskStatus)) {
    return c.json({ error: "Status must be open or done." }, 400);
  }
  const dueDate = body.dueDate === undefined ? existing.dueDate : parseDueDate(body.dueDate);
  if (typeof dueDate === "string" && dueDate.startsWith("Due date")) {
    return c.json({ error: dueDate }, 400);
  }

  const status = (body.status as TaskStatus | undefined) ?? existing.status;
  try {
    const task = updateTask(existing.id, {
      title: typeof body.title === "string" ? body.title : existing.title,
      description:
        body.description === undefined
          ? existing.description
          : typeof body.description === "string"
            ? body.description
            : null,
      location:
        body.location === undefined
          ? existing.location
          : typeof body.location === "string"
            ? body.location
            : null,
      dueDate,
      status,
      completedOn: status === "done" ? (existing.completedOn ?? todayDate()) : null,
    });
    return c.json({ task });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update task.";
    return c.json({ error: message }, 400);
  }
});

tasksRoutes.post("/:id/status", async (c) => {
  const body = (await c.req.json()) as { status?: unknown; date?: unknown };
  if (!taskStatuses.includes(body.status as TaskStatus)) {
    return c.json({ error: "Status must be open or done." }, 400);
  }
  const date = typeof body.date === "string" ? body.date : todayDate();
  if (!isCalendarDate(date)) {
    return c.json({ error: "Date must be YYYY-MM-DD." }, 400);
  }

  try {
    const task = setTaskStatus(c.req.param("id"), body.status as TaskStatus, date);
    if (!task) {
      return c.json({ error: "Task not found." }, 404);
    }
    return c.json({ task });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update task.";
    return c.json({ error: message }, 400);
  }
});

tasksRoutes.delete("/:id", (c) => {
  if (!deleteTask(c.req.param("id"))) {
    return c.json({ error: "Task not found." }, 404);
  }
  return c.json({ ok: true });
});
