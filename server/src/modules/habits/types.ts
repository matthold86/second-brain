export const habitKinds = ["boolean", "time", "duration", "count"] as const;
export const habitCadences = ["daily", "weekdays", "custom"] as const;

export type HabitKind = (typeof habitKinds)[number];
export type HabitCadence = (typeof habitCadences)[number];

export type HabitRecord = {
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

export type HabitDayItem = HabitRecord & {
  value: string | null;
  logged: boolean;
  scheduled: boolean;
};

export type HabitInput = {
  name: string;
  kind: HabitKind;
  cadence: HabitCadence;
  days?: number[];
  time?: string | null;
  includeInReview?: boolean;
};

export type HabitReviewAnswer = {
  habitId: string;
  value: string | boolean | number | null;
};
