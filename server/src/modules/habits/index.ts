import { habitsForDate, saveHabitAnswers } from "./store.js";
import type { HabitReviewAnswer } from "./types.js";
import { habitsRoutes } from "./routes.js";

export { habitsRoutes };
export { seedDefaultHabits } from "./store.js";

export const habitsModule = {
  id: "habits" as const,
  getDay: (date: string) => ({
    module: "habits" as const,
    title: "Habits",
    items: habitsForDate(date),
  }),
  getReviewSection: (date: string) => ({
    module: "habits" as const,
    title: "Habits",
    prompts: habitsForDate(date).filter((habit) =>
      habit.scheduled ? habit.includeInReview : true,
    ),
  }),
  saveReview: (date: string, answers: unknown) => {
    const list = Array.isArray(answers) ? (answers as HabitReviewAnswer[]) : [];
    saveHabitAnswers(date, list);
  },
};
