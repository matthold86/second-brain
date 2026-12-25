import { FormEvent, useEffect, useState } from "react";
import { createIngredient, createMeal, deleteMeal, fetchIngredients, fetchMeals, updateMeal } from "../../kernel/api";
import { isCompleteQuantity, isQuantityInput } from "../../kernel/quantity";
import { IngredientPicker } from "../ingredients/IngredientPicker";
import type { Ingredient } from "../ingredients/types";
import { MealRecipeModal } from "./MealRecipeModal";
import {
  emptyIngredient,
  emptyMealForm,
  mealToForm,
  mealSlotLabel,
  mealSlots,
  mealTypeLabel,
  servingsLabel,
  type Meal,
  type MealFormState,
  type MealSlot,
} from "./types";

export function MealsPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [form, setForm] = useState<MealFormState>(emptyMealForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openMeal, setOpenMeal] = useState<Meal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [mealPayload, ingredientPayload] = await Promise.all([fetchMeals(), fetchIngredients()]);
    setMeals(mealPayload.meals);
    setIngredients(ingredientPayload.ingredients);
  }

  async function addIngredient(name: string) {
    const payload = await createIngredient(name);
    setIngredients((current) =>
      current.some((ingredient) => ingredient.id === payload.ingredient.id)
        ? current
        : [...current, payload.ingredient].sort((a, b) => a.name.localeCompare(b.name)),
    );
    return payload.ingredient;
  }

  useEffect(() => {
    load().catch(() => setError("Could not load meals."));
  }, []);

  function startEdit(meal: Meal) {
    setEditingId(meal.id);
    setForm(mealToForm(meal));
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyMealForm());
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (form.ingredients.some((ingredient) => !isCompleteQuantity(ingredient.quantity))) {
        throw new Error("Quantity must be a number or decimal.");
      }
      if (editingId) {
        await updateMeal(editingId, form);
      } else {
        await createMeal(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save meal.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await deleteMeal(id);
      if (editingId === id) {
        resetForm();
      }
      if (openMeal?.id === id) {
        setOpenMeal(null);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete meal.");
    }
  }

  return (
    <div className="stack">
      <header>
        <p className="eyebrow">Meals</p>
        <h1>Recipe library</h1>
        <p className="lede">
          Save meals once, then put them on Today. Open a recipe to add its ingredients to the
          grocery list.
        </p>
      </header>

      <section className="panel">
        <h2>{editingId ? "Edit meal" : "New meal"}</h2>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Name
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Korean beef"
              required
            />
          </label>
          <fieldset className="day-picks">
            <legend>Meal type</legend>
            {mealSlots.map((slot: MealSlot) => (
              <label key={slot} className="check">
                <input
                  type="checkbox"
                  checked={form.slots.includes(slot)}
                  onChange={(event) => {
                    const slots = event.target.checked
                      ? mealSlots.filter((item) => item === slot || form.slots.includes(item))
                      : form.slots.filter((item) => item !== slot);
                    setForm({ ...form, slots });
                  }}
                />
                {mealSlotLabel(slot)}
              </label>
            ))}
          </fieldset>
          <label>
            Servings
            <input
              type="number"
              min={1}
              step={1}
              value={form.servings}
              onChange={(event) => setForm({ ...form, servings: event.target.value })}
              placeholder="4"
            />
          </label>
          <label>
            Notes
            <textarea
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="Optional recipe notes"
              rows={3}
            />
          </label>

          <div className="ingredient-editor">
            <p className="ingredient-heading">Ingredients</p>
            {form.ingredients.map((ingredient, index) => (
              <div key={index} className="ingredient-row">
                <input
                  value={ingredient.quantity}
                  onChange={(event) => {
                    if (!isQuantityInput(event.target.value)) {
                      return;
                    }
                    const ingredients = form.ingredients.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, quantity: event.target.value } : item,
                    );
                    setForm({ ...form, ingredients });
                  }}
                  placeholder="Qty"
                  inputMode="decimal"
                  aria-label={`Ingredient ${index + 1} quantity`}
                />
                <input
                  value={ingredient.unit}
                  onChange={(event) => {
                    const ingredients = form.ingredients.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, unit: event.target.value } : item,
                    );
                    setForm({ ...form, ingredients });
                  }}
                  placeholder="Unit"
                  aria-label={`Ingredient ${index + 1} unit`}
                />
                <IngredientPicker
                  ingredients={ingredients}
                  name={ingredient.name}
                  ingredientId={ingredient.ingredientId}
                  ariaLabel={`Ingredient ${index + 1} name`}
                  onChange={(next) => {
                    const nextIngredients = form.ingredients.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, name: next.name, ingredientId: next.ingredientId }
                        : item,
                    );
                    setForm({ ...form, ingredients: nextIngredients });
                  }}
                  onCreate={addIngredient}
                />
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => {
                    const ingredients = form.ingredients.filter((_, itemIndex) => itemIndex !== index);
                    setForm({
                      ...form,
                      ingredients: ingredients.length > 0 ? ingredients : [emptyIngredient()],
                    });
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              className="button secondary"
              type="button"
              onClick={() => setForm({ ...form, ingredients: [...form.ingredients, emptyIngredient()] })}
            >
              Add ingredient
            </button>
          </div>

          {error ? <p className="error">{error}</p> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add meal"}
            </button>
            {editingId ? (
              <button className="button secondary" type="button" onClick={resetForm}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Library</h2>
        {meals.length === 0 ? (
          <p className="empty">No meals yet.</p>
        ) : (
          <ul className="habit-list">
            {meals.map((meal) => (
              <li key={meal.id}>
                <div>
                  <strong>{meal.name}</strong>
                  <p>
                    {mealTypeLabel(meal.slots)}
                    {servingsLabel(meal.servings) ? ` · ${servingsLabel(meal.servings)}` : ""}
                    {meal.ingredients.length > 0
                      ? ` · ${meal.ingredients.length} ingredient${meal.ingredients.length === 1 ? "" : "s"}`
                      : ""}
                  </p>
                </div>
                <div className="actions">
                  <button className="button secondary" type="button" onClick={() => setOpenMeal(meal)}>
                    Open
                  </button>
                  <button className="button secondary" type="button" onClick={() => startEdit(meal)}>
                    Edit
                  </button>
                  <button className="button secondary" type="button" onClick={() => remove(meal.id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {openMeal ? <MealRecipeModal meal={openMeal} onClose={() => setOpenMeal(null)} /> : null}
    </div>
  );
}
