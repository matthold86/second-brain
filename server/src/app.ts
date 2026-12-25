import fs from "node:fs";
import path from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { getDay } from "./kernel/day.js";
import { isCalendarDate, todayDate } from "./kernel/dates.js";
import { env } from "./kernel/env.js";
import { registeredModules } from "./kernel/registry.js";
import { getReview, saveReview } from "./kernel/review.js";
import { sqlite } from "./kernel/db.js";
import { groceryRoutes } from "./modules/grocery/index.js";
import { habitsRoutes } from "./modules/habits/index.js";
import { ingredientsRoutes } from "./modules/ingredients/index.js";
import { mealsRoutes } from "./modules/meals/index.js";
import { tasksRoutes } from "./modules/tasks/index.js";

export const app = new Hono();

app.use("/api/*", cors());

app.get("/api/health", (c) => {
  sqlite.prepare("SELECT 1").get();
  return c.json({
    ok: true,
    date: todayDate(),
    modules: registeredModules.map((module) => module.id),
  });
});

app.get("/api/days/:date", (c) => {
  const date = c.req.param("date");
  if (!isCalendarDate(date)) {
    return c.json({ error: "Date must be YYYY-MM-DD." }, 400);
  }
  return c.json(getDay(date));
});

app.route("/api/habits", habitsRoutes);
app.route("/api/meals", mealsRoutes);
app.route("/api/grocery", groceryRoutes);
app.route("/api/ingredients", ingredientsRoutes);
app.route("/api/tasks", tasksRoutes);

app.get("/api/reviews/:date", (c) => {
  const date = c.req.param("date");
  if (!isCalendarDate(date)) {
    return c.json({ error: "Date must be YYYY-MM-DD." }, 400);
  }
  return c.json(getReview(date));
});

app.post("/api/reviews/:date", async (c) => {
  const date = c.req.param("date");
  if (!isCalendarDate(date)) {
    return c.json({ error: "Date must be YYYY-MM-DD." }, 400);
  }

  try {
    return c.json(saveReview(date, await c.req.json()));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save review.";
    return c.json({ error: message }, 400);
  }
});

if (fs.existsSync(env.webDistPath)) {
  const relativeDist = path.relative(process.cwd(), env.webDistPath) || ".";

  app.use("/*", serveStatic({ root: relativeDist }));
  app.get("/*", serveStatic({ path: path.join(relativeDist, "index.html") }));
}
