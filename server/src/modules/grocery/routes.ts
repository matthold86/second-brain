import { Hono } from "hono";
import {
  clearCheckedGroceryItems,
  createGroceryItem,
  deleteGroceryItem,
  getGroceryItem,
  listGroceryItems,
  updateGroceryItem,
} from "./store.js";

export const groceryRoutes = new Hono();

groceryRoutes.get("/", (c) => {
  return c.json({ items: listGroceryItems() });
});

groceryRoutes.post("/", async (c) => {
  const body = (await c.req.json()) as {
    ingredientId?: unknown;
    name?: unknown;
    quantity?: unknown;
    unit?: unknown;
  };
  if (body.ingredientId != null && typeof body.ingredientId !== "string") {
    return c.json({ error: "Ingredient id must be text." }, 400);
  }
  if (
    (typeof body.name !== "string" || body.name.trim() === "") &&
    (typeof body.ingredientId !== "string" || body.ingredientId.trim() === "")
  ) {
    return c.json({ error: "Name is required." }, 400);
  }
  if (body.quantity != null && typeof body.quantity !== "string") {
    return c.json({ error: "Quantity must be text." }, 400);
  }
  if (body.unit != null && typeof body.unit !== "string") {
    return c.json({ error: "Unit must be text." }, 400);
  }

  try {
    return c.json(
      {
        item: createGroceryItem({
          ingredientId: typeof body.ingredientId === "string" ? body.ingredientId : null,
          name: typeof body.name === "string" ? body.name : "",
          quantity: typeof body.quantity === "string" ? body.quantity : null,
          unit: typeof body.unit === "string" ? body.unit : null,
        }),
      },
      201,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add grocery item.";
    return c.json({ error: message }, 400);
  }
});

groceryRoutes.post("/clear-checked", (c) => {
  return c.json({ cleared: clearCheckedGroceryItems(), items: listGroceryItems() });
});

groceryRoutes.patch("/:id", async (c) => {
  const existing = getGroceryItem(c.req.param("id"));
  if (!existing) {
    return c.json({ error: "Grocery item not found." }, 404);
  }

  const body = (await c.req.json()) as {
    ingredientId?: unknown;
    name?: unknown;
    quantity?: unknown;
    unit?: unknown;
    checked?: unknown;
  };
  if (body.ingredientId != null && typeof body.ingredientId !== "string") {
    return c.json({ error: "Ingredient id must be text." }, 400);
  }
  if (body.name != null && (typeof body.name !== "string" || body.name.trim() === "")) {
    return c.json({ error: "Name is required." }, 400);
  }
  if (body.quantity != null && typeof body.quantity !== "string") {
    return c.json({ error: "Quantity must be text." }, 400);
  }
  if (body.unit != null && typeof body.unit !== "string") {
    return c.json({ error: "Unit must be text." }, 400);
  }
  if (body.checked != null && typeof body.checked !== "boolean") {
    return c.json({ error: "Checked must be true or false." }, 400);
  }

  try {
    return c.json({
      item: updateGroceryItem(existing.id, {
        ingredientId: typeof body.ingredientId === "string" ? body.ingredientId : undefined,
        name: typeof body.name === "string" ? body.name : undefined,
        quantity: body.quantity === undefined ? undefined : (body.quantity as string | null),
        unit: body.unit === undefined ? undefined : (body.unit as string | null),
        checked: typeof body.checked === "boolean" ? body.checked : undefined,
      }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update grocery item.";
    return c.json({ error: message }, 400);
  }
});

groceryRoutes.delete("/:id", (c) => {
  if (!deleteGroceryItem(c.req.param("id"))) {
    return c.json({ error: "Grocery item not found." }, 404);
  }
  return c.json({ ok: true });
});
