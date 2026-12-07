/** Converts display text such as "$29.99" or "Item total: $39.98" into integer cents. */
export function parseToCents(displayedPrice: string): number {
  const match = displayedPrice.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  if (!match) {
    throw new Error(`No numeric value found in price text: "${displayedPrice}"`);
  }
  return Math.round(parseFloat(match[0]) * 100);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
