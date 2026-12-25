export const mealSlots = ["breakfast", "lunch", "dinner", "snack"] as const;

export type MealSlot = (typeof mealSlots)[number];
export type MealAdherence = "followed" | "deviated";

export type MealIngredient = {
  id: string;
  ingredientId: string | null;
  name: string;
  quantity: string | null;
  unit: string | null;
  sortOrder: number;
};

export type Meal = {
  id: string;
  name: string;
  slots: MealSlot[];
  servings: number | null;
  notes: string | null;
  ingredients: MealIngredient[];
  createdAt: string;
};

export type MealPlanEntry = {
  id: string;
  slot: MealSlot;
  meal: Meal;
  adherence: MealAdherence | null;
  deviationNote: string | null;
};

export type MealSlotItem = {
  slot: MealSlot;
  meals: MealPlanEntry[];
};

export type MealIngredientForm = {
  ingredientId: string;
  name: string;
  quantity: string;
  unit: string;
};

export type MealFormState = {
  name: string;
  slots: MealSlot[];
  servings: string;
  notes: string;
  ingredients: MealIngredientForm[];
};

export const emptyIngredient = (): MealIngredientForm => ({
  ingredientId: "",
  name: "",
  quantity: "",
  unit: "",
});

export const emptyMealForm = (): MealFormState => ({
  name: "",
  slots: [...mealSlots],
  servings: "",
  notes: "",
  ingredients: [emptyIngredient()],
});

export function mealToForm(meal: Meal): MealFormState {
  return {
    name: meal.name,
    slots: meal.slots,
    servings: meal.servings == null ? "" : String(meal.servings),
    notes: meal.notes ?? "",
    ingredients:
      meal.ingredients.length > 0
        ? meal.ingredients.map((ingredient) => ({
            ingredientId: ingredient.ingredientId ?? "",
            name: ingredient.name,
            quantity: ingredient.quantity ?? "",
            unit: ingredient.unit ?? "",
          }))
        : [emptyIngredient()],
  };
}

export function mealSlotLabel(slot: MealSlot): string {
  if (slot === "snack") {
    return "Snacks";
  }
  return slot[0].toUpperCase() + slot.slice(1);
}

export function mealFitsSlot(slots: MealSlot[], slot: MealSlot): boolean {
  return slots.length === 0 || slots.includes(slot);
}

export function mealTypeLabel(slots: MealSlot[]): string {
  if (slots.length === 0 || slots.length === mealSlots.length) {
    return "Any meal";
  }
  return slots.map(mealSlotLabel).join(" · ");
}

export function servingsLabel(servings: number | null): string | null {
  if (servings == null) {
    return null;
  }
  return servings === 1 ? "Serves 1" : `Serves ${servings}`;
}

export function ingredientLabel(ingredient: {
  name: string;
  quantity: string | null;
  unit: string | null;
}): string {
  return [ingredient.quantity, ingredient.unit, ingredient.name].filter(Boolean).join(" ");
}
