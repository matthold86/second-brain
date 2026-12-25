import { Hono } from "hono";
import {
  createIngredient,
  deleteIngredientIfUnused,
  getIngredient,
  listIngredients,
} from "./store.js";

export const ingredientsRoutes = new Hono();

ingredientsRoutes.get("/", (c) => {
  return c.json({ ingredients: listIngredients(c.req.query("q")) });
});

ingredientsRoutes.post("/", async (c) => {
  const body = (await c.req.json()) as { name?: unknown };
  if (typeof body.name !== "string" || body.name.trim() === "") {
    return c.json({ error: "Name is required." }, 400);
  }

  try {
    return c.json({ ingredient: createIngredient(body.name) }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add ingredient.";
    return c.json({ error: message }, 400);
  }
});

ingredientsRoutes.delete("/:id", (c) => {
  const existing = getIngredient(c.req.param("id"));
  if (!existing) {
    return c.json({ error: "Ingredient not found." }, 404);
  }
  if (!deleteIngredientIfUnused(existing.id)) {
    return c.json({ error: "Ingredient is still used by a recipe or grocery item." }, 400);
  }
  return c.json({ ok: true });
});
