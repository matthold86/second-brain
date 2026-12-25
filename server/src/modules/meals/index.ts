import { mealsForDate, mealsForReview, saveMealAnswers } from "./store.js";
import type { MealReviewAnswer } from "./types.js";
import { mealsRoutes } from "./routes.js";

export { mealsRoutes };

export const mealsModule = {
  id: "meals" as const,
  getDay: (date: string) => ({
    module: "meals" as const,
    title: "Meals",
    items: mealsForDate(date),
  }),
  getReviewSection: (date: string) => ({
    module: "meals" as const,
    title: "Food",
    prompts: mealsForReview(date),
  }),
  saveReview: (date: string, answers: unknown) => {
    const list = Array.isArray(answers) ? (answers as MealReviewAnswer[]) : [];
    saveMealAnswers(date, list);
  },
};
