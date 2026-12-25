import type { GroceryItem } from "../modules/grocery/types";
import type { Ingredient } from "../modules/ingredients/types";
import type { Habit, HabitDayItem, HabitFormState } from "../modules/habits/types";
import type { Meal, MealFormState, MealPlanEntry, MealSlot, MealSlotItem } from "../modules/meals/types";
import type { Task, TaskStatus } from "../modules/tasks/types";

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

export function fetchTasks() {
  return request<{ tasks: Task[] }>("/api/tasks");
}

export function createTask(form: {
  title: string;
  description: string;
  location: string;
  dueDate: string;
}) {
  return request<{ task: Task }>("/api/tasks", {
    method: "POST",
    body: JSON.stringify({
      title: form.title,
      description: form.description || null,
      location: form.location || null,
      dueDate: form.dueDate || null,
    }),
  });
}

export function updateTask(
  id: string,
  form: {
    title: string;
    description: string;
    location: string;
    dueDate: string;
  },
) {
  return request<{ task: Task }>(`/api/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      title: form.title,
      description: form.description || null,
      location: form.location || null,
      dueDate: form.dueDate || null,
    }),
  });
}

export function setTaskStatus(id: string, status: TaskStatus, date: string) {
  return request<{ task: Task }>(`/api/tasks/${id}/status`, {
    method: "POST",
    body: JSON.stringify({ status, date }),
  });
}

export function deleteTask(id: string) {
  return request<{ ok: true }>(`/api/tasks/${id}`, {
    method: "DELETE",
  });
}

export function taskItems(lane: { items: unknown[] } | undefined): Task[] {
  return (lane?.items ?? []) as Task[];
}

export function taskPrompts(section: ReviewSection | undefined): Task[] {
  return (section?.prompts ?? []) as Task[];
}

export function fetchMeals() {
  return request<{ meals: Meal[] }>("/api/meals");
}

function mealPayload(form: MealFormState) {
  return {
    name: form.name,
    slots: form.slots,
    servings: form.servings === "" ? null : Number(form.servings),
    notes: form.notes || null,
    ingredients: form.ingredients
      .filter((ingredient) => ingredient.name.trim() !== "")
      .map((ingredient) => ({
        ingredientId: ingredient.ingredientId || null,
        name: ingredient.name,
        quantity: ingredient.quantity || null,
        unit: ingredient.unit || null,
      })),
  };
}

export function createMeal(form: MealFormState) {
  return request<{ meal: Meal }>("/api/meals", {
    method: "POST",
    body: JSON.stringify(mealPayload(form)),
  });
}

export function updateMeal(id: string, form: MealFormState) {
  return request<{ meal: Meal }>(`/api/meals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(mealPayload(form)),
  });
}

export function deleteMeal(id: string) {
  return request<{ ok: true }>(`/api/meals/${id}`, {
    method: "DELETE",
  });
}

export function addMealToGrocery(id: string) {
  return request<{ items: GroceryItem[] }>(`/api/meals/${id}/grocery`, {
    method: "POST",
  });
}

export function addMealPlan(date: string, slot: MealSlot, mealId: string) {
  return request<{ slot: MealSlotItem }>(`/api/meals/plans/${date}/${slot}`, {
    method: "POST",
    body: JSON.stringify({ mealId }),
  });
}

export function removeMealPlan(planId: string) {
  return request<{ ok: true }>(`/api/meals/plans/${planId}`, {
    method: "DELETE",
  });
}

export function mealItems(lane: { items: unknown[] } | undefined): MealSlotItem[] {
  return (lane?.items ?? []) as MealSlotItem[];
}

export function mealPrompts(section: ReviewSection | undefined): MealPlanEntry[] {
  return (section?.prompts ?? []) as MealPlanEntry[];
}

export function fetchGrocery() {
  return request<{ items: GroceryItem[] }>("/api/grocery");
}

export function fetchIngredients() {
  return request<{ ingredients: Ingredient[] }>("/api/ingredients");
}

export function createIngredient(name: string) {
  return request<{ ingredient: Ingredient }>("/api/ingredients", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function createGroceryItem(form: {
  name: string;
  ingredientId?: string;
  quantity: string;
  unit: string;
}) {
  return request<{ item: GroceryItem }>("/api/grocery", {
    method: "POST",
    body: JSON.stringify({
      ingredientId: form.ingredientId || null,
      name: form.name,
      quantity: form.quantity || null,
      unit: form.unit || null,
    }),
  });
}

export function updateGroceryItem(
  id: string,
  patch: {
    ingredientId?: string;
    name?: string;
    quantity?: string | null;
    unit?: string | null;
    checked?: boolean;
  },
) {
  return request<{ item: GroceryItem }>(`/api/grocery/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteGroceryItem(id: string) {
  return request<{ ok: true }>(`/api/grocery/${id}`, {
    method: "DELETE",
  });
}

export function clearCheckedGrocery() {
  return request<{ cleared: number; items: GroceryItem[] }>("/api/grocery/clear-checked", {
    method: "POST",
  });
}
