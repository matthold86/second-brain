import { randomUUID } from "node:crypto";
import { sqlite } from "../../kernel/db.js";
import { getMeal } from "../meals/store.js";
import type { GroceryItemInput, GroceryItemRecord } from "./types.js";

type GroceryRow = {
  id: string;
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

function mapItem(row: GroceryRow): GroceryItemRecord {
  return {
    id: row.id,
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

function parseQuantity(value: string | null): number | null {
  if (value == null) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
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

function findOpenMatch(name: string, unit: string | null): GroceryItemRecord | null {
  const row = sqlite
    .prepare(
      `SELECT * FROM grocery_items
       WHERE checked = 0
         AND lower(name) = lower(?)
         AND ifnull(unit, '') = ifnull(?, '')
       ORDER BY sort_order ASC
       LIMIT 1`,
    )
    .get(name, unit) as GroceryRow | undefined;
  return row ? mapItem(row) : null;
}

export function createGroceryItem(input: GroceryItemInput): GroceryItemRecord {
  const name = input.name.trim();
  if (name === "") {
    throw new Error("Name is required.");
  }

  const id = randomUUID();
  sqlite
    .prepare(
      `INSERT INTO grocery_items (
        id, name, quantity, unit, source_meal_id, checked, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .run(
      id,
      name,
      cleanOptionalText(input.quantity),
      cleanOptionalText(input.unit),
      input.sourceMealId ?? null,
      nextSortOrder(),
      new Date().toISOString(),
    );

  return getGroceryItem(id)!;
}

export function addOrMergeGroceryItem(input: GroceryItemInput): GroceryItemRecord {
  const name = input.name.trim();
  if (name === "") {
    throw new Error("Name is required.");
  }

  const quantity = cleanOptionalText(input.quantity);
  const unit = cleanOptionalText(input.unit);
  const existing = findOpenMatch(name, unit);
  if (!existing) {
    return createGroceryItem({
      name,
      quantity,
      unit,
      sourceMealId: input.sourceMealId ?? null,
    });
  }

  const existingQty = parseQuantity(existing.quantity);
  const incomingQty = parseQuantity(quantity);
  const nextQuantity =
    existingQty != null && incomingQty != null
      ? String(existingQty + incomingQty)
      : existing.quantity ?? quantity;

  sqlite
    .prepare("UPDATE grocery_items SET quantity = ? WHERE id = ?")
    .run(nextQuantity, existing.id);
  return getGroceryItem(existing.id)!;
}

export function addMealToGrocery(mealId: string): GroceryItemRecord[] {
  const meal = getMeal(mealId);
  if (!meal) {
    throw new Error("Meal not found.");
  }

  const run = sqlite.transaction(() => {
    for (const ingredient of meal.ingredients) {
      addOrMergeGroceryItem({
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

  const name = input.name === undefined ? existing.name : input.name.trim();
  if (name === "") {
    throw new Error("Name is required.");
  }

  sqlite
    .prepare(
      `UPDATE grocery_items
       SET name = ?, quantity = ?, unit = ?, checked = ?
       WHERE id = ?`,
    )
    .run(
      name,
      input.quantity === undefined ? existing.quantity : cleanOptionalText(input.quantity),
      input.unit === undefined ? existing.unit : cleanOptionalText(input.unit),
      input.checked === undefined ? (existing.checked ? 1 : 0) : input.checked ? 1 : 0,
      id,
    );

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
