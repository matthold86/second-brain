import type { Habit, HabitDayItem, HabitFormState } from "../modules/habits/types";

export type DayLane = {
  module: string;
  title: string;
  items: unknown[];
};

export type DayPayload = {
  date: string;
  label: string;
  pendingReviewDate: string | null;
  lanes: DayLane[];
};

export type ReviewSection = {
  module: string;
  title: string;
  prompts: unknown[];
};

export type ReviewPayload = {
  date: string;
  label: string;
  completedAt: string | null;
  sections: ReviewSection[];
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? `Request failed: ${response.status}`);
  }
  return payload;
}

export function todayDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function fetchDay(date: string) {
  return request<DayPayload>(`/api/days/${date}`);
}

export function fetchReview(date: string) {
  return request<ReviewPayload>(`/api/reviews/${date}`);
}

export function saveReview(
  date: string,
  answers: Record<string, unknown>,
) {
  return request<ReviewPayload>(`/api/reviews/${date}`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

export function fetchHabits() {
  return request<{ habits: Habit[] }>("/api/habits");
}

export function createHabit(form: HabitFormState) {
  return request<{ habit: Habit }>("/api/habits", {
    method: "POST",
    body: JSON.stringify({
      ...form,
      time: form.time || null,
    }),
  });
}

export function updateHabit(id: string, form: HabitFormState) {
  return request<{ habit: Habit }>(`/api/habits/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      ...form,
      time: form.time || null,
    }),
  });
}

export function archiveHabit(id: string) {
  return request<{ habit: Habit }>(`/api/habits/${id}/archive`, {
    method: "POST",
  });
}

export function saveHabitLog(
  id: string,
  date: string,
  value: string | boolean | null,
) {
  return request<{ habit: HabitDayItem }>(`/api/habits/${id}/logs/${date}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  });
}

export function habitItems(lane: DayLane | undefined): HabitDayItem[] {
  return (lane?.items ?? []) as HabitDayItem[];
}

export function habitPrompts(section: ReviewSection | undefined): HabitDayItem[] {
  return (section?.prompts ?? []) as HabitDayItem[];
}
