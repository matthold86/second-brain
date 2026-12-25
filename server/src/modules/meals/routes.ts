import { Hono } from "hono";
import { isCalendarDate } from "../../kernel/dates.js";
import { addMealToGrocery } from "../grocery/store.js";
import {
  addMealPlan,
  createMeal,
  deleteMeal,
  getMeal,
  isMealSlot,
  normalizeMealSlots,
  listMeals,
  removeMealPlan,
  updateMeal,
} from "./store.js";
import type { MealIngredientInput } from "./types.js";

function parseIngredients(value: unknown): MealIngredientInput[] | string {
  if (value == null) {
    return [];
  }
  if (!Array.isArray(value)) {
    return "Ingredients must be a list.";
  }

  const ingredients: MealIngredientInput[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") {
      return "Each ingredient needs a name.";
    }
    const ingredient = item as Record<string, unknown>;
    if (ingredient.ingredientId != null && typeof ingredient.ingredientId !== "string") {
      return "Ingredient id must be text.";
    }
    if (ingredient.name != null && typeof ingredient.name !== "string") {
      return "Each ingredient needs a name.";
    }
    if (
      (typeof ingredient.name !== "string" || ingredient.name.trim() === "") &&
      (typeof ingredient.ingredientId !== "string" || ingredient.ingredientId.trim() === "")
    ) {
      return "Each ingredient needs a name.";
    }
    if (ingredient.quantity != null && typeof ingredient.quantity !== "string") {
      return "Ingredient quantity must be text.";
    }
    if (ingredient.unit != null && typeof ingredient.unit !== "string") {
      return "Ingredient unit must be text.";
    }
    ingredients.push({
      ingredientId: typeof ingredient.ingredientId === "string" ? ingredient.ingredientId : null,
      name: typeof ingredient.name === "string" ? ingredient.name : "",
      quantity: typeof ingredient.quantity === "string" ? ingredient.quantity : null,
      unit: typeof ingredient.unit === "string" ? ingredient.unit : null,
    });
  }
  return ingredients;
}

function parseMealInput(body: unknown) {
  if (!body || typeof body !== "object") {
    return "Meal payload is required.";
  }
  const input = body as Record<string, unknown>;
  if (typeof input.name !== "string" || input.name.trim() === "") {
    return "Name is required.";
  }
  const slots = normalizeMealSlots(input.slots);
  if (!slots) {
    return "Meal type must be breakfast, lunch, dinner, or snacks.";
  }
  if (input.notes != null && typeof input.notes !== "string") {
    return "Notes must be text.";
  }
  const servings = parseServings(input.servings);
  if (typeof servings === "string") {
    return servings;
  }
  const ingredients = parseIngredients(input.ingredients);
  if (typeof ingredients === "string") {
    return ingredients;
  }
  return {
    name: input.name,
    slots,
    servings,
    notes: typeof input.notes === "string" ? input.notes : null,
    ingredients,
  };
}

function parseServings(value: unknown): number | null | string {
  if (value == null || value === "") {
    return null;
  }
  const servings = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isInteger(servings) || servings < 1) {
    return "Servings must be a whole number.";
  }
  return servings;
}

export const mealsRoutes = new Hono();

mealsRoutes.get("/", (c) => {
  return c.json({ meals: listMeals() });
});

mealsRoutes.post("/", async (c) => {
  const parsed = parseMealInput(await c.req.json());
  if (typeof parsed === "string") {
    return c.json({ error: parsed }, 400);
  }
  try {
    return c.json({ meal: createMeal(parsed) }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create meal.";
    return c.json({ error: message }, 400);
  }
});

mealsRoutes.post("/plans/:date/:slot", async (c) => {
  const date = c.req.param("date");
  const slot = c.req.param("slot");
  if (!isCalendarDate(date)) {
    return c.json({ error: "Date must be YYYY-MM-DD." }, 400);
  }
  if (!isMealSlot(slot)) {
    return c.json({ error: "Slot must be breakfast, lunch, dinner, or snacks." }, 400);
  }

  const body = (await c.req.json()) as { mealId?: unknown };
  if (typeof body.mealId !== "string" || body.mealId.trim() === "") {
    return c.json({ error: "Meal id is required." }, 400);
  }

  try {
    return c.json({ slot: addMealPlan(date, slot, body.mealId) }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add meal.";
    const status = message === "Meal not found." ? 404 : 400;
    return c.json({ error: message }, status);
  }
});

mealsRoutes.delete("/plans/:planId", (c) => {
  if (!removeMealPlan(c.req.param("planId"))) {
    return c.json({ error: "Planned meal not found." }, 404);
  }
  return c.json({ ok: true });
});

mealsRoutes.get("/:id", (c) => {
  const meal = getMeal(c.req.param("id"));
  if (!meal) {
    return c.json({ error: "Meal not found." }, 404);
  }
  return c.json({ meal });
});

mealsRoutes.patch("/:id", async (c) => {
  const existing = getMeal(c.req.param("id"));
  if (!existing) {
    return c.json({ error: "Meal not found." }, 404);
  }

  const body = (await c.req.json()) as Record<string, unknown>;
  const parsed = parseMealInput({
    name: body.name ?? existing.name,
    slots: body.slots ?? existing.slots,
    servings: body.servings === undefined ? existing.servings : body.servings,
    notes: body.notes === undefined ? existing.notes : body.notes,
    ingredients:
      body.ingredients ??
      existing.ingredients.map((ingredient) => ({
        ingredientId: ingredient.ingredientId,
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
      })),
  });
  if (typeof parsed === "string") {
    return c.json({ error: parsed }, 400);
  }

  try {
    return c.json({ meal: updateMeal(existing.id, parsed) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update meal.";
    return c.json({ error: message }, 400);
  }
});

mealsRoutes.delete("/:id", (c) => {
  if (!deleteMeal(c.req.param("id"))) {
    return c.json({ error: "Meal not found." }, 404);
  }
  return c.json({ ok: true });
});

mealsRoutes.post("/:id/grocery", (c) => {
  try {
    return c.json({ items: addMealToGrocery(c.req.param("id")) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add ingredients.";
    const status = message === "Meal not found." ? 404 : 400;
    return c.json({ error: message }, status);
  }
});
