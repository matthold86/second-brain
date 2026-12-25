const QUANTITY_PATTERN = /^(?:\d+\.?\d*|\.\d+)$/;
const FRACTION_PATTERN = /^(\d+)\s*\/\s*(\d+)$/;

export function isQuantityInput(value: string): boolean {
  return value === "" || /^(?:\d+\.?\d*|\.\d*)$/.test(value);
}

export function parseQuantity(value: string | null | undefined): number | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === "" || !QUANTITY_PATTERN.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeQuantity(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  const parsed = parseQuantity(trimmed);
  if (parsed == null) {
    throw new Error("Quantity must be a number or decimal.");
  }
  return formatQuantity(parsed);
}

export function formatQuantity(value: number): string {
  return String(Number(value.toFixed(4)));
}

export function addQuantities(
  left: string | null | undefined,
  right: string | null | undefined,
): string | null {
  const leftQty = parseQuantity(left ?? null);
  const rightQty = parseQuantity(right ?? null);
  if (leftQty != null && rightQty != null) {
    return formatQuantity(leftQty + rightQty);
  }
  if (leftQty != null) {
    return formatQuantity(leftQty);
  }
  if (rightQty != null) {
    return formatQuantity(rightQty);
  }
  return null;
}

export function fractionToDecimal(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const match = value.trim().match(FRACTION_PATTERN);
  if (!match) {
    return null;
  }
  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null;
  }
  return formatQuantity(numerator / denominator);
}
