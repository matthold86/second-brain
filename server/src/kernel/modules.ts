export type ModuleId =
  | "habits"
  | "meals"
  | "grocery"
  | "tasks"
  | "fitness"
  | "reading";

export type DayContribution = {
  module: ModuleId;
  title: string;
  items: unknown[];
};

export type ReviewSection = {
  module: ModuleId;
  title: string;
  prompts: unknown[];
};

export type DayModule = {
  id: ModuleId;
  getDay: (date: string) => DayContribution;
};

export type ReviewModule = {
  id: ModuleId;
  getReviewSection: (date: string) => ReviewSection;
  saveReview?: (date: string, answers: unknown) => void;
};
