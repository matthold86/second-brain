import { formatDisplayDate } from "./dates.js";
import { dayModules } from "./registry.js";
import { pendingReviewDate } from "./review.js";

export function getDay(date: string) {
  return {
    date,
    label: formatDisplayDate(date),
    pendingReviewDate: pendingReviewDate(),
    lanes: dayModules.map((module) => module.getDay(date)),
  };
}
