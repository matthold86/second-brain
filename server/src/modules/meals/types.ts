export const mealSlots = ["breakfast", "lunch", "dinner", "snack"] as const;
export const mealAdherences = ["followed", "deviated"] as const;

export type MealSlot = (typeof mealSlots)[number];
export type MealAdherence = (typeof mealAdherences)[number];

export type MealIngredient = {
  id: string;
  ingredientId: string | null;
  name: string;
  quantity: string | null;
  unit: string | null;
  sortOrder: number;
};

export type MealRecord = {
  id: string;
  name: string;
  slots: MealSlot[];
  servings: number | null;
  notes: string | null;
  ingredients: MealIngredient[];
  createdAt: string;
};

export type MealIngredientInput = {
  ingredientId?: string | null;
  name: string;
  quantity?: string | null;
  unit?: string | null;
};

export type MealInput = {
  name: string;
  slots: MealSlot[];
  servings?: number | null;
  notes?: string | null;
  ingredients?: MealIngredientInput[];
};

export type MealPlanEntry = {
  id: string;
  slot: MealSlot;
  meal: MealRecord;
  adherence: MealAdherence | null;
  deviationNote: string | null;
};

export type MealSlotItem = {
  slot: MealSlot;
  meals: MealPlanEntry[];
};

export type MealReviewAnswer = {
  planId: string;
  adherence: MealAdherence | null;
  deviationNote?: string | null;
};
