import { FormEvent, useEffect, useState } from "react";
import {
  clearCheckedGrocery,
  createGroceryItem,
  deleteGroceryItem,
  fetchGrocery,
  updateGroceryItem,
} from "../../kernel/api";
import { groceryItemLabel, type GroceryItem } from "./types";

export function GroceryPage() {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const payload = await fetchGrocery();
    setItems(payload.items);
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
      await createGroceryItem({ name, quantity, unit });
      setName("");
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
            <button className="button secondary" type="button" onClick={() => remove(item.id)}>
              Delete
            </button>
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
          Add items by hand, or open a recipe and tap Add to grocery list. Check items off while
          you shop.
        </p>
      </header>

      <section className="panel">
        <h2>Add item</h2>
        <form className="form" onSubmit={onSubmit}>
          <div className="ingredient-row grocery-add">
            <input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Qty"
              aria-label="Quantity"
            />
            <input
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              placeholder="Unit"
              aria-label="Unit"
            />
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Milk"
              aria-label="Item name"
              required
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
    </div>
  );
}
