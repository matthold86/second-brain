import { tasksForDate, tasksForReview, saveTaskAnswers } from "./store.js";
import type { TaskReviewAnswer } from "./types.js";
import { tasksRoutes } from "./routes.js";

export { tasksRoutes };

export const tasksModule = {
  id: "tasks" as const,
  getDay: (date: string) => ({
    module: "tasks" as const,
    title: "Tasks",
    items: tasksForDate(date),
  }),
  getReviewSection: (date: string) => ({
    module: "tasks" as const,
    title: "Tasks",
    prompts: tasksForReview(date),
  }),
  saveReview: (date: string, answers: unknown) => {
    const list = Array.isArray(answers) ? (answers as TaskReviewAnswer[]) : [];
    saveTaskAnswers(date, list);
  },
};
