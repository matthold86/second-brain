export type GroceryItemRecord = {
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

export type GroceryItemInput = {
  ingredientId?: string | null;
  name: string;
  quantity?: string | null;
  unit?: string | null;
  sourceMealId?: string | null;
};
