import { randomUUID } from "node:crypto";
import { sqlite } from "../../kernel/db.js";
import { isCalendarDate } from "../../kernel/dates.js";
import { normalizeQuantity } from "../../kernel/quantity.js";
import { resolveIngredient } from "../ingredients/store.js";
import type {
  MealAdherence,
  MealIngredient,
  MealIngredientInput,
  MealInput,
  MealPlanEntry,
  MealRecord,
  MealReviewAnswer,
  MealSlot,
  MealSlotItem,
} from "./types.js";
import { mealAdherences, mealSlots } from "./types.js";

type MealRow = {
  id: string;
  name: string;
  slots: string;
  servings: number | null;
  notes: string | null;
  created_at: string;
};

type IngredientRow = {
  id: string;
  meal_id: string;
  ingredient_id: string | null;
  name: string;
  quantity: string | null;
  unit: string | null;
  sort_order: number;
};

type PlanRow = {
  id: string;
  date: string;
  slot: MealSlot;
  meal_id: string;
  adherence: MealAdherence | null;
  deviation_note: string | null;
  sort_order: number;
};

function cleanOptionalText(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function isMealSlot(value: unknown): value is MealSlot {
  return typeof value === "string" && mealSlots.includes(value as MealSlot);
}

export function isMealAdherence(value: unknown): value is MealAdherence {
  return typeof value === "string" && mealAdherences.includes(value as MealAdherence);
}

export function normalizeMealSlots(value: unknown): MealSlot[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const selected = new Set<MealSlot>();
  for (const item of value) {
    if (!isMealSlot(item)) {
      return null;
    }
    selected.add(item);
  }
  return mealSlots.filter((slot) => selected.has(slot));
}

function parseStoredSlots(value: string): MealSlot[] {
  try {
    return normalizeMealSlots(JSON.parse(value)) ?? [...mealSlots];
  } catch {
    return [...mealSlots];
  }
}

function mapIngredient(row: IngredientRow): MealIngredient {
  return {
    id: row.id,
    ingredientId: row.ingredient_id,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    sortOrder: row.sort_order,
  };
}

function ingredientsForMeal(mealId: string): MealIngredient[] {
  const rows = sqlite
    .prepare(
      `SELECT
         meal_ingredients.id,
         meal_ingredients.meal_id,
         meal_ingredients.ingredient_id,
         COALESCE(ingredients.name, meal_ingredients.name) AS name,
         meal_ingredients.quantity,
         meal_ingredients.unit,
         meal_ingredients.sort_order
       FROM meal_ingredients
       LEFT JOIN ingredients ON ingredients.id = meal_ingredients.ingredient_id
       WHERE meal_ingredients.meal_id = ?
       ORDER BY meal_ingredients.sort_order ASC, name ASC`,
    )
    .all(mealId) as IngredientRow[];
  return rows.map(mapIngredient);
}

function mapMeal(row: MealRow): MealRecord {
  return {
    id: row.id,
    name: row.name,
    slots: parseStoredSlots(row.slots),
    servings: row.servings,
    notes: row.notes,
    ingredients: ingredientsForMeal(row.id),
    createdAt: row.created_at,
  };
}

function cleanServings(value: number | null | undefined): number | null {
  if (value == null) {
    return null;
  }
  if (!Number.isInteger(value) || value < 1) {
    throw new Error("Servings must be a whole number.");
  }
  return value;
}

function cleanIngredients(ingredients: MealIngredientInput[] | undefined): MealIngredientInput[] {
  return (ingredients ?? [])
    .map((ingredient) => ({
      ingredientId: ingredient.ingredientId ?? null,
      name: ingredient.name.trim(),
      quantity: normalizeQuantity(ingredient.quantity),
      unit: cleanOptionalText(ingredient.unit),
    }))
    .filter((ingredient) => ingredient.name !== "" || Boolean(ingredient.ingredientId));
}

function replaceIngredients(mealId: string, ingredients: MealIngredientInput[]) {
  sqlite.prepare("DELETE FROM meal_ingredients WHERE meal_id = ?").run(mealId);
  const insert = sqlite.prepare(
    `INSERT INTO meal_ingredients (id, meal_id, ingredient_id, name, quantity, unit, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  ingredients.forEach((ingredient, index) => {
    const resolved = resolveIngredient({
      ingredientId: ingredient.ingredientId,
      name: ingredient.name,
    });
    insert.run(
      randomUUID(),
      mealId,
      resolved.id,
      resolved.name,
      ingredient.quantity ?? null,
      ingredient.unit ?? null,
      index + 1,
    );
  });
}

export function listMeals(): MealRecord[] {
  const rows = sqlite
    .prepare("SELECT * FROM meals ORDER BY name ASC, created_at ASC")
    .all() as MealRow[];
  return rows.map(mapMeal);
}

export function getMeal(id: string): MealRecord | null {
  const row = sqlite.prepare("SELECT * FROM meals WHERE id = ?").get(id) as MealRow | undefined;
  return row ? mapMeal(row) : null;
}

export function createMeal(input: MealInput): MealRecord {
  const name = input.name.trim();
  if (name === "") {
    throw new Error("Name is required.");
  }
  const slots = normalizeMealSlots(input.slots);
  if (!slots) {
    throw new Error("Meal type must be breakfast, lunch, dinner, or snacks.");
  }

  const id = randomUUID();
  const ingredients = cleanIngredients(input.ingredients);
  const run = sqlite.transaction(() => {
    sqlite
      .prepare(
        `INSERT INTO meals (id, name, slots, servings, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        name,
        JSON.stringify(slots),
        cleanServings(input.servings),
        cleanOptionalText(input.notes),
        new Date().toISOString(),
      );
    replaceIngredients(id, ingredients);
  });
  run();
  return getMeal(id)!;
}

export function updateMeal(id: string, input: MealInput): MealRecord | null {
  const existing = getMeal(id);
  if (!existing) {
    return null;
  }

  const name = input.name.trim();
  if (name === "") {
    throw new Error("Name is required.");
  }
  const slots = normalizeMealSlots(input.slots);
  if (!slots) {
    throw new Error("Meal type must be breakfast, lunch, dinner, or snacks.");
  }

  const ingredients = cleanIngredients(input.ingredients);
  const run = sqlite.transaction(() => {
    sqlite
      .prepare("UPDATE meals SET name = ?, slots = ?, servings = ?, notes = ? WHERE id = ?")
      .run(name, JSON.stringify(slots), cleanServings(input.servings), cleanOptionalText(input.notes), id);
    replaceIngredients(id, ingredients);
  });
  run();
  return getMeal(id);
}

export function deleteMeal(id: string): boolean {
  const existing = getMeal(id);
  if (!existing) {
    return false;
  }

  const run = sqlite.transaction(() => {
    sqlite.prepare("DELETE FROM meal_plans WHERE meal_id = ?").run(id);
    sqlite.prepare("DELETE FROM meals WHERE id = ?").run(id);
  });
  run();
  return true;
}

function mapPlan(row: PlanRow): MealPlanEntry | null {
  const meal = getMeal(row.meal_id);
  if (!meal) {
    return null;
  }
  return {
    id: row.id,
    slot: row.slot,
    meal,
    adherence: row.adherence,
    deviationNote: row.deviation_note,
  };
}

function plansForSlot(date: string, slot: MealSlot): MealPlanEntry[] {
  const rows = sqlite
    .prepare(
      `SELECT * FROM meal_plans
       WHERE date = ? AND slot = ?
       ORDER BY sort_order ASC, id ASC`,
    )
    .all(date, slot) as PlanRow[];
  return rows.map(mapPlan).filter((entry): entry is MealPlanEntry => entry != null);
}

function slotItem(date: string, slot: MealSlot): MealSlotItem {
  return { slot, meals: plansForSlot(date, slot) };
}

export function mealsForDate(date: string): MealSlotItem[] {
  return mealSlots.map((slot) => slotItem(date, slot));
}

export function mealsForReview(date: string): MealPlanEntry[] {
  return mealsForDate(date).flatMap((item) => item.meals);
}

function nextPlanSortOrder(date: string, slot: MealSlot): number {
  const row = sqlite
    .prepare(
      "SELECT COALESCE(MAX(sort_order), 0) AS max FROM meal_plans WHERE date = ? AND slot = ?",
    )
    .get(date, slot) as { max: number };
  return row.max + 1;
}

export function addMealPlan(date: string, slot: MealSlot, mealId: string): MealSlotItem {
  if (!isCalendarDate(date)) {
    throw new Error("Date must be YYYY-MM-DD.");
  }
  if (!isMealSlot(slot)) {
    throw new Error("Slot must be breakfast, lunch, dinner, or snacks.");
  }

  const meal = getMeal(mealId);
  if (!meal) {
    throw new Error("Meal not found.");
  }

  const existing = sqlite
    .prepare("SELECT id FROM meal_plans WHERE date = ? AND slot = ? AND meal_id = ?")
    .get(date, slot, mealId);
  if (existing) {
    throw new Error("That meal is already on this slot.");
  }

  sqlite
    .prepare(
      `INSERT INTO meal_plans (id, date, slot, meal_id, adherence, deviation_note, sort_order)
       VALUES (?, ?, ?, ?, NULL, NULL, ?)`,
    )
    .run(randomUUID(), date, slot, mealId, nextPlanSortOrder(date, slot));

  return slotItem(date, slot);
}

export function removeMealPlan(planId: string): boolean {
  const result = sqlite.prepare("DELETE FROM meal_plans WHERE id = ?").run(planId);
  return result.changes > 0;
}

export function saveMealAnswers(date: string, answers: MealReviewAnswer[]) {
  const planned = new Map(mealsForReview(date).map((item) => [item.id, item]));

  for (const answer of answers) {
    if (!planned.has(answer.planId)) {
      continue;
    }
    const adherence = answer.adherence;
    if (adherence != null && !isMealAdherence(adherence)) {
      throw new Error("Adherence must be followed or deviated.");
    }
    sqlite
      .prepare(
        `UPDATE meal_plans
         SET adherence = ?, deviation_note = ?
         WHERE id = ?`,
      )
      .run(
        adherence,
        adherence === "deviated" ? cleanOptionalText(answer.deviationNote) : null,
        answer.planId,
      );
  }
}
