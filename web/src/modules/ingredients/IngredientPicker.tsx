import { useEffect, useMemo, useRef, useState } from "react";
import type { Ingredient } from "./types";

type IngredientPickerProps = {
  ingredients: Ingredient[];
  name: string;
  ingredientId: string;
  placeholder?: string;
  ariaLabel: string;
  required?: boolean;
  onChange: (next: { name: string; ingredientId: string }) => void;
  onCreate?: (name: string) => Promise<Ingredient>;
  allowCreate?: boolean;
};

export function IngredientPicker({
  ingredients,
  name,
  ingredientId,
  placeholder = "Ingredient",
  ariaLabel,
  required = false,
  onChange,
  onCreate,
  allowCreate = true,
}: IngredientPickerProps) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const query = name.trim();

  const matches = useMemo(() => {
    if (query === "") {
      return ingredients.slice(0, 8);
    }
    const needle = query.toLowerCase();
    return ingredients
      .filter((ingredient) => ingredient.name.toLowerCase().includes(needle))
      .slice(0, 8);
  }, [ingredients, query]);

  const exactMatch = ingredients.find(
    (ingredient) => ingredient.name.toLowerCase() === query.toLowerCase(),
  );
  const canAdd = allowCreate && Boolean(onCreate) && query !== "" && !exactMatch;

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  async function addTyped() {
    if (!canAdd || creating || !onCreate) {
      return;
    }
    setCreating(true);
    try {
      const ingredient = await onCreate(query);
      onChange({ name: ingredient.name, ingredientId: ingredient.id });
      setOpen(false);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="ingredient-picker" ref={rootRef}>
      <input
        value={name}
        onChange={(event) => {
          onChange({ name: event.target.value, ingredientId: "" });
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={open}
        required={required}
        autoComplete="off"
      />
      {open && (matches.length > 0 || canAdd) ? (
        <ul className="ingredient-picker-menu" role="listbox">
          {matches.map((ingredient) => (
            <li key={ingredient.id}>
              <button
                type="button"
                className={ingredient.id === ingredientId ? "selected" : undefined}
                onClick={() => {
                  onChange({ name: ingredient.name, ingredientId: ingredient.id });
                  setOpen(false);
                }}
              >
                {ingredient.name}
              </button>
            </li>
          ))}
          {canAdd ? (
            <li>
              <button type="button" className="add" onClick={() => addTyped()} disabled={creating}>
                {creating ? "Adding…" : `Add "${query}"`}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
