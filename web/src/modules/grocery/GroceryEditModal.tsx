import { FormEvent, useState } from "react";
import { updateGroceryItem } from "../../kernel/api";
import { isCompleteQuantity, isQuantityInput } from "../../kernel/quantity";
import { IngredientPicker } from "../ingredients/IngredientPicker";
import type { Ingredient } from "../ingredients/types";
import type { GroceryItem } from "./types";

type GroceryEditModalProps = {
  item: GroceryItem;
  ingredients: Ingredient[];
  onClose: () => void;
  onSaved: () => void;
};

export function GroceryEditModal({
  item,
  ingredients,
  onClose,
  onSaved,
}: GroceryEditModalProps) {
  const [name, setName] = useState(item.name);
  const [ingredientId, setIngredientId] = useState(item.ingredientId ?? "");
  const [quantity, setQuantity] = useState(item.quantity ?? "");
  const [unit, setUnit] = useState(item.unit ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (!ingredientId && !ingredients.some((ingredient) => ingredient.name.toLowerCase() === name.trim().toLowerCase())) {
        throw new Error("Choose an ingredient from the list.");
      }
      if (!isCompleteQuantity(quantity)) {
        throw new Error("Quantity must be a number or decimal.");
      }
      await updateGroceryItem(item.id, {
        ingredientId: ingredientId || undefined,
        name,
        quantity: quantity || null,
        unit: unit || null,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save item.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-labelledby="grocery-edit-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Grocery</p>
        <h2 id="grocery-edit-title">Edit item</h2>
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
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button className="button secondary" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
