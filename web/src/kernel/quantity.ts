export function isQuantityInput(value: string): boolean {
  return value === "" || /^(?:\d+\.?\d*|\.\d*)$/.test(value);
}

export function isCompleteQuantity(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || /^(?:\d+\.?\d*|\.\d+)$/.test(trimmed);
}
