import { sqlite } from "./db.js";
import { addDays, formatDisplayDate, todayDate } from "./dates.js";
import { reviewModules } from "./registry.js";

export function getReview(date: string) {
  const completed = sqlite
    .prepare("SELECT completed_at FROM day_reviews WHERE date = ?")
    .get(date) as { completed_at: string } | undefined;

  return {
    date,
    label: formatDisplayDate(date),
    completedAt: completed?.completed_at ?? null,
    sections: reviewModules.map((module) => module.getReviewSection(date)),
  };
}

export function saveReview(date: string, body: unknown) {
  const answers =
    body && typeof body === "object" && "answers" in body
      ? ((body as { answers: Record<string, unknown> }).answers ?? {})
      : {};

  const run = sqlite.transaction(() => {
    for (const module of reviewModules) {
      module.saveReview?.(date, answers[module.id]);
    }
    sqlite
      .prepare(
        `INSERT INTO day_reviews (date, completed_at)
         VALUES (?, ?)
         ON CONFLICT(date) DO UPDATE SET completed_at = excluded.completed_at`,
      )
      .run(date, new Date().toISOString());
  });

  run();
  return getReview(date);
}

export function pendingReviewDate(): string | null {
  const yesterday = addDays(todayDate(), -1);
  const completed = sqlite
    .prepare("SELECT date FROM day_reviews WHERE date = ?")
    .get(yesterday);
  return completed ? null : yesterday;
}
