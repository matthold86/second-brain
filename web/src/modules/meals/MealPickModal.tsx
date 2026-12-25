import { useEffect, useState } from "react";
import { fetchMeals } from "../../kernel/api";
import { mealFitsSlot, mealSlotLabel, mealTypeLabel, type Meal, type MealSlot } from "./types";

type MealPickModalProps = {
  slot: MealSlot;
  existingMealIds: string[];
  onClose: () => void;
  onPick: (meal: Meal) => void;
};

export function MealPickModal({ slot, existingMealIds, onClose, onPick }: MealPickModalProps) {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMeals()
      .then((payload) => {
        setMeals(payload.meals);
        setError(null);
      })
      .catch(() => setError("Could not load meals."))
      .finally(() => setLoading(false));
  }, []);

  const preferred = meals.filter((meal) => mealFitsSlot(meal.slots, slot));
  const others = meals.filter((meal) => !mealFitsSlot(meal.slots, slot));
  const ordered = [...preferred, ...others];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-labelledby="meal-pick-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Today</p>
        <h2 id="meal-pick-title">{mealSlotLabel(slot)}</h2>
        <p className="lede">Add one or more meals from the library. You can add several dishes to the same slot.</p>

        {error ? <p className="error">{error}</p> : null}
        {loading ? <p className="empty">Loading meals…</p> : null}
        {!loading && ordered.length === 0 && !error ? (
          <p className="empty">Add a meal in the Meals library first.</p>
        ) : null}
        {!loading && ordered.length > 0 ? (
          <ul className="habit-day-list">
            {ordered.map((meal) => {
              const alreadyAdded = existingMealIds.includes(meal.id);
              return (
                <li key={meal.id}>
                  <div>
                    <strong>{meal.name}</strong>
                    <p>{mealTypeLabel(meal.slots)}</p>
                  </div>
                  <button
                    className="button secondary"
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => onPick(meal)}
                  >
                    {alreadyAdded ? "Added" : "Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        <div className="actions">
          <button className="button" type="button" onClick={onClose}>
            Done
          </button>
        </div>
      </section>
    </div>
  );
}
