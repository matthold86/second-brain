import { randomUUID } from "node:crypto";
import { sqlite } from "../../kernel/db.js";
import { addQuantities, normalizeQuantity } from "../../kernel/quantity.js";
import { requireStoredIngredient } from "../ingredients/store.js";
import { getMeal } from "../meals/store.js";
import type { GroceryItemInput, GroceryItemRecord } from "./types.js";

type GroceryRow = {
  id: string;
  ingredient_id: string | null;
  name: string;
  quantity: string | null;
  unit: string | null;
  source_meal_id: string | null;
  checked: number;
  sort_order: number;
  created_at: string;
};

function cleanOptionalText(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function cleanUnit(value: string | null | undefined): string | null {
  return cleanOptionalText(value);
}

function unitsMatch(left: string | null, right: string | null): boolean {
  return (left ?? "").trim().toLowerCase() === (right ?? "").trim().toLowerCase();
}

function mapItem(row: GroceryRow): GroceryItemRecord {
  return {
    id: row.id,
    ingredientId: row.ingredient_id,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    sourceMealId: row.source_meal_id,
    checked: Boolean(row.checked),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

function nextSortOrder(): number {
  const row = sqlite
    .prepare("SELECT COALESCE(MAX(sort_order), 0) AS max FROM grocery_items")
    .get() as { max: number };
  return row.max + 1;
}

export function listGroceryItems(): GroceryItemRecord[] {
  const rows = sqlite
    .prepare(
      `SELECT * FROM grocery_items
       ORDER BY checked ASC, sort_order ASC, created_at ASC`,
    )
    .all() as GroceryRow[];
  return rows.map(mapItem);
}

export function getGroceryItem(id: string): GroceryItemRecord | null {
  const row = sqlite.prepare("SELECT * FROM grocery_items WHERE id = ?").get(id) as
    | GroceryRow
    | undefined;
  return row ? mapItem(row) : null;
}

function findOpenMatch(
  ingredientId: string,
  unit: string | null,
  excludeId?: string,
): GroceryItemRecord | null {
  const rows = sqlite
    .prepare(
      `SELECT * FROM grocery_items
       WHERE checked = 0
         AND ingredient_id = ?
       ORDER BY sort_order ASC, created_at ASC`,
    )
    .all(ingredientId) as GroceryRow[];

  const match = rows.find(
    (row) => row.id !== excludeId && unitsMatch(row.unit, unit),
  );
  return match ? mapItem(match) : null;
}

function insertGroceryItem(input: {
  ingredientId: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  sourceMealId: string | null;
}): GroceryItemRecord {
  const id = randomUUID();
  sqlite
    .prepare(
      `INSERT INTO grocery_items (
        id, ingredient_id, name, quantity, unit, source_meal_id, checked, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .run(
      id,
      input.ingredientId,
      input.name,
      input.quantity,
      input.unit,
      input.sourceMealId,
      nextSortOrder(),
      new Date().toISOString(),
    );

  return getGroceryItem(id)!;
}

export function createGroceryItem(input: GroceryItemInput): GroceryItemRecord {
  return addOrMergeGroceryItem(input);
}

export function addOrMergeGroceryItem(input: GroceryItemInput): GroceryItemRecord {
  const ingredient = requireStoredIngredient({
    ingredientId: input.ingredientId,
    name: input.name,
  });

  const quantity = normalizeQuantity(input.quantity);
  const unit = cleanUnit(input.unit);
  const existing = findOpenMatch(ingredient.id, unit);
  if (!existing) {
    return insertGroceryItem({
      ingredientId: ingredient.id,
      name: ingredient.name,
      quantity,
      unit,
      sourceMealId: input.sourceMealId ?? null,
    });
  }

  sqlite
    .prepare("UPDATE grocery_items SET quantity = ?, name = ? WHERE id = ?")
    .run(addQuantities(existing.quantity, quantity), ingredient.name, existing.id);
  return getGroceryItem(existing.id)!;
}

export function addMealToGrocery(mealId: string): GroceryItemRecord[] {
  const meal = getMeal(mealId);
  if (!meal) {
    throw new Error("Meal not found.");
  }

  const run = sqlite.transaction(() => {
    for (const ingredient of meal.ingredients) {
      if (!ingredient.ingredientId) {
        throw new Error("Recipe ingredients must come from the ingredient list.");
      }
      addOrMergeGroceryItem({
        ingredientId: ingredient.ingredientId,
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
        sourceMealId: meal.id,
      });
    }
  });
  run();
  return listGroceryItems();
}

export function updateGroceryItem(
  id: string,
  input: Partial<GroceryItemInput> & { checked?: boolean },
): GroceryItemRecord | null {
  const existing = getGroceryItem(id);
  if (!existing) {
    return null;
  }

  const ingredient =
    input.ingredientId !== undefined || input.name !== undefined
      ? requireStoredIngredient({
          ingredientId: input.ingredientId,
          name: input.name ?? existing.name,
        })
      : null;

  const nextIngredientId = ingredient?.id ?? existing.ingredientId;
  const nextName = ingredient?.name ?? existing.name;
  const nextQuantity =
    input.quantity === undefined ? existing.quantity : normalizeQuantity(input.quantity);
  const nextUnit = input.unit === undefined ? existing.unit : cleanUnit(input.unit);
  const nextChecked = input.checked === undefined ? existing.checked : input.checked;

  sqlite
    .prepare(
      `UPDATE grocery_items
       SET ingredient_id = ?, name = ?, quantity = ?, unit = ?, checked = ?
       WHERE id = ?`,
    )
    .run(
      nextIngredientId,
      nextName,
      nextQuantity,
      nextUnit,
      nextChecked ? 1 : 0,
      id,
    );

  if (!nextChecked && nextIngredientId) {
    const match = findOpenMatch(nextIngredientId, nextUnit, id);
    if (match) {
      sqlite
        .prepare("UPDATE grocery_items SET quantity = ?, name = ? WHERE id = ?")
        .run(addQuantities(match.quantity, nextQuantity), nextName, match.id);
      sqlite.prepare("DELETE FROM grocery_items WHERE id = ?").run(id);
      return getGroceryItem(match.id);
    }
  }

  return getGroceryItem(id);
}

export function deleteGroceryItem(id: string): boolean {
  const result = sqlite.prepare("DELETE FROM grocery_items WHERE id = ?").run(id);
  return result.changes > 0;
}

export function clearCheckedGroceryItems(): number {
  const result = sqlite.prepare("DELETE FROM grocery_items WHERE checked = 1").run();
  return result.changes;
}
