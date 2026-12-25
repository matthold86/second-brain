import { randomUUID } from "node:crypto";
import { sqlite } from "../../kernel/db.js";
import type { IngredientRecord } from "./types.js";

type IngredientRow = {
  id: string;
  name: string;
  created_at: string;
};

function mapIngredient(row: IngredientRow): IngredientRecord {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  };
}

export function listIngredients(query?: string): IngredientRecord[] {
  const trimmed = query?.trim() ?? "";
  const rows = (
    trimmed === ""
      ? sqlite.prepare("SELECT * FROM ingredients ORDER BY name COLLATE NOCASE ASC").all()
      : sqlite
          .prepare(
            `SELECT * FROM ingredients
             WHERE name LIKE ? COLLATE NOCASE
             ORDER BY name COLLATE NOCASE ASC`,
          )
          .all(`%${trimmed}%`)
  ) as IngredientRow[];
  return rows.map(mapIngredient);
}

export function getIngredient(id: string): IngredientRecord | null {
  const row = sqlite.prepare("SELECT * FROM ingredients WHERE id = ?").get(id) as
    | IngredientRow
    | undefined;
  return row ? mapIngredient(row) : null;
}

export function findIngredientByName(name: string): IngredientRecord | null {
  const trimmed = name.trim();
  if (trimmed === "") {
    return null;
  }
  const row = sqlite
    .prepare("SELECT * FROM ingredients WHERE name = ? COLLATE NOCASE")
    .get(trimmed) as IngredientRow | undefined;
  return row ? mapIngredient(row) : null;
}

export function createIngredient(name: string): IngredientRecord {
  const trimmed = name.trim();
  if (trimmed === "") {
    throw new Error("Name is required.");
  }

  const existing = findIngredientByName(trimmed);
  if (existing) {
    return existing;
  }

  const id = randomUUID();
  sqlite
    .prepare("INSERT INTO ingredients (id, name, created_at) VALUES (?, ?, ?)")
    .run(id, trimmed, new Date().toISOString());
  return getIngredient(id)!;
}

export function requireStoredIngredient(input: {
  ingredientId?: string | null;
  name?: string | null;
}): IngredientRecord {
  if (input.ingredientId) {
    const existing = getIngredient(input.ingredientId);
    if (!existing) {
      throw new Error("Choose an ingredient from the list.");
    }
    return existing;
  }

  if (typeof input.name === "string" && input.name.trim() !== "") {
    const existing = findIngredientByName(input.name);
    if (existing) {
      return existing;
    }
  }

  throw new Error("Choose an ingredient from the list.");
}

export function resolveIngredient(input: {
  ingredientId?: string | null;
  name?: string | null;
}): IngredientRecord {
  if (input.ingredientId) {
    const existing = getIngredient(input.ingredientId);
    if (!existing) {
      throw new Error("Ingredient not found.");
    }
    return existing;
  }

  if (typeof input.name === "string" && input.name.trim() !== "") {
    return createIngredient(input.name);
  }

  throw new Error("Ingredient is required.");
}

export function deleteIngredientIfUnused(id: string): boolean {
  const usedByMeal = sqlite
    .prepare("SELECT 1 FROM meal_ingredients WHERE ingredient_id = ? LIMIT 1")
    .get(id);
  const usedByGrocery = sqlite
    .prepare("SELECT 1 FROM grocery_items WHERE ingredient_id = ? LIMIT 1")
    .get(id);
  if (usedByMeal || usedByGrocery) {
    return false;
  }
  const result = sqlite.prepare("DELETE FROM ingredients WHERE id = ?").run(id);
  return result.changes > 0;
}
