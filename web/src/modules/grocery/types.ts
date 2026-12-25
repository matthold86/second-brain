export type GroceryItem = {
  id: string;
  ingredientId: string | null;
  name: string;
  quantity: string | null;
  unit: string | null;
  sourceMealId: string | null;
  checked: boolean;
  sortOrder: number;
  createdAt: string;
};

export function groceryItemLabel(item: GroceryItem): string {
  return [item.quantity, item.unit, item.name].filter(Boolean).join(" ");
}
