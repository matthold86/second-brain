import { useState } from "react";
import { addMealToGrocery } from "../../kernel/api";
import { ingredientLabel, mealTypeLabel, servingsLabel, type Meal } from "./types";

type MealRecipeModalProps = {
  meal: Meal;
  onClose: () => void;
};

export function MealRecipeModal({ meal, onClose }: MealRecipeModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  async function onAdd() {
    setAdding(true);
    setError(null);
    try {
      await addMealToGrocery(meal.id);
      setAdded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add ingredients.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-labelledby="meal-recipe-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Recipe</p>
        <h2 id="meal-recipe-title">{meal.name}</h2>
        <p className="lede">
          {[mealTypeLabel(meal.slots), servingsLabel(meal.servings)].filter(Boolean).join(" · ")}
        </p>

        {meal.notes ? <p className="recipe-notes">{meal.notes}</p> : null}

        {meal.ingredients.length > 0 ? (
          <ul className="recipe-ingredients">
            {meal.ingredients.map((ingredient) => (
              <li key={ingredient.id}>{ingredientLabel(ingredient)}</li>
            ))}
          </ul>
        ) : (
          <p className="empty">No ingredients listed yet.</p>
        )}

        {error ? <p className="error">{error}</p> : null}
        {added ? <p className="lede">Ingredients added to the grocery list.</p> : null}

        <div className="actions">
          <button
            className="button"
            type="button"
            onClick={onAdd}
            disabled={adding || meal.ingredients.length === 0}
          >
            {adding ? "Adding…" : added ? "Added to grocery list" : "Add to grocery list"}
          </button>
          <button className="button secondary" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
