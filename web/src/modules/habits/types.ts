export type HabitKind = "boolean" | "time" | "duration" | "count";
export type HabitCadence = "daily" | "weekdays" | "custom";

export type Habit = {
  id: string;
  name: string;
  kind: HabitKind;
  cadence: HabitCadence;
  days: number[];
  time: string | null;
  includeInReview: boolean;
  archived: boolean;
  sortOrder: number;
};

export type HabitDayItem = Habit & {
  value: string | null;
  logged: boolean;
  scheduled: boolean;
};

export type HabitFormState = {
  name: string;
  kind: HabitKind;
  cadence: HabitCadence;
  days: number[];
  time: string;
  includeInReview: boolean;
};

export const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function emptyHabitForm(): HabitFormState {
  return {
    name: "",
    kind: "boolean",
    cadence: "daily",
    days: [1, 2, 3, 4, 5],
    time: "",
    includeInReview: true,
  };
}

export function habitToForm(habit: Habit): HabitFormState {
  return {
    name: habit.name,
    kind: habit.kind,
    cadence: habit.cadence,
    days: habit.days.length > 0 ? habit.days : [1, 2, 3, 4, 5],
    time: habit.time ?? "",
    includeInReview: habit.includeInReview,
  };
}

export function formatClockTime(value: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return value;
  }

  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${period}`;
}

export function formatHabitValue(habit: HabitDayItem): string {
  if (!habit.logged || habit.value == null) {
    return "";
  }
  if (habit.kind === "boolean") {
    return habit.value === "true" ? "Yes" : "No";
  }
  if (habit.kind === "time") {
    return formatClockTime(habit.value);
  }
  if (habit.kind === "duration") {
    return `${habit.value} min`;
  }
  return habit.value;
}

export function cadenceLabel(habit: Habit): string {
  if (habit.cadence === "daily") {
    return "Daily";
  }
  if (habit.cadence === "weekdays") {
    return "Weekdays";
  }
  return habit.days.map((day) => weekdayLabels[day]).join(", ");
}

export function habitScheduleLabel(habit: Habit): string {
  return habit.time
    ? `${cadenceLabel(habit)} · ${formatClockTime(habit.time)}`
    : cadenceLabel(habit);
}

export function habitDayLabel(habit: HabitDayItem): string {
  const schedule = habitScheduleLabel(habit);
  return habit.scheduled ? schedule : `Extra · ${schedule}`;
}

export function weekdayIndex(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
}

export function isHabitDueOn(habit: Habit, date: string): boolean {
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
