import { FormEvent, useEffect, useState } from "react";
import {
  clearCheckedGrocery,
  createGroceryItem,
  deleteGroceryItem,
  fetchGrocery,
  fetchIngredients,
  updateGroceryItem,
} from "../../kernel/api";
import { isCompleteQuantity, isQuantityInput } from "../../kernel/quantity";
import { IngredientPicker } from "../ingredients/IngredientPicker";
import type { Ingredient } from "../ingredients/types";
import { GroceryEditModal } from "./GroceryEditModal";
import { groceryItemLabel, type GroceryItem } from "./types";

export function GroceryPage() {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [name, setName] = useState("");
  const [ingredientId, setIngredientId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [editing, setEditing] = useState<GroceryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [groceryPayload, ingredientPayload] = await Promise.all([
      fetchGrocery(),
      fetchIngredients(),
    ]);
    setItems(groceryPayload.items);
    setIngredients(ingredientPayload.ingredients);
  }

  useEffect(() => {
    load().catch(() => setError("Could not load the grocery list."));
  }, []);

  const openItems = items.filter((item) => !item.checked);
  const checkedItems = items.filter((item) => item.checked);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (
        !ingredientId &&
        !ingredients.some((ingredient) => ingredient.name.toLowerCase() === name.trim().toLowerCase())
      ) {
        throw new Error("Choose an ingredient from the list.");
      }
      if (!isCompleteQuantity(quantity)) {
        throw new Error("Quantity must be a number or decimal.");
      }
      await createGroceryItem({ name, ingredientId, quantity, unit });
      setName("");
      setIngredientId("");
      setQuantity("");
      setUnit("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add item.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item: GroceryItem) {
    setError(null);
    try {
      await updateGroceryItem(item.id, { checked: !item.checked });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update item.");
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await deleteGroceryItem(id);
      if (editing?.id === id) {
        setEditing(null);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete item.");
    }
  }

  async function clearChecked() {
    setError(null);
    try {
      await clearCheckedGrocery();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear checked items.");
    }
  }

  function renderItems(list: GroceryItem[], empty: string) {
    if (list.length === 0) {
      return <p className="empty">{empty}</p>;
    }

    return (
      <ul className="grocery-list">
        {list.map((item) => (
          <li key={item.id} className={item.checked ? "checked" : undefined}>
            <label className="grocery-check">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggle(item)}
              />
              <span>{groceryItemLabel(item)}</span>
            </label>
            <div className="habit-day-actions">
              <button className="button secondary" type="button" onClick={() => setEditing(item)}>
                Edit
              </button>
              <button className="button secondary" type="button" onClick={() => remove(item.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="stack">
      <header>
        <p className="eyebrow">Grocery</p>
        <h1>Shopping list</h1>
        <p className="lede">
          Add stored ingredients by hand, or open a recipe and tap Add to grocery list. Matching
          ingredients with the same unit combine. Check items off while you shop.
        </p>
      </header>

      <section className="panel">
        <h2>Add item</h2>
        <form className="form" onSubmit={onSubmit}>
          <div className="ingredient-row grocery-add">
            <input
              value={quantity}
              onChange={(event) => {
                if (isQuantityInput(event.target.value)) {
                  setQuantity(event.target.value);
                }
              }}
              placeholder="Qty"
              inputMode="decimal"
              aria-label="Quantity"
            />
            <input
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              placeholder="Unit"
              aria-label="Unit"
            />
            <IngredientPicker
              ingredients={ingredients}
              name={name}
              ingredientId={ingredientId}
              placeholder="Milk"
              ariaLabel="Item name"
              required
              allowCreate={false}
              onChange={(next) => {
                setName(next.name);
                setIngredientId(next.ingredientId);
              }}
            />
          </div>
          {error ? <p className="error">{error}</p> : null}
          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Adding…" : "Add item"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>To buy</h2>
        {renderItems(openItems, "Nothing left to buy.")}
      </section>

      <section className="panel">
        <div className="lane-head">
          <h2>Checked</h2>
          {checkedItems.length > 0 ? (
            <button className="button secondary" type="button" onClick={clearChecked}>
              Clear checked
            </button>
          ) : null}
        </div>
        {renderItems(checkedItems, "No checked items.")}
      </section>

      {editing ? (
        <GroceryEditModal
          item={editing}
          ingredients={ingredients}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
      ) : null}
    </div>
  );
}
