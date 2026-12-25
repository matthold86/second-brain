export type GroceryItemRecord = {
  id: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  sourceMealId: string | null;
  checked: boolean;
  sortOrder: number;
  createdAt: string;
};

export type GroceryItemInput = {
  name: string;
  quantity?: string | null;
  unit?: string | null;
  sourceMealId?: string | null;
};
