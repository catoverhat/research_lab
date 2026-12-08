/**
 * Whether a price about to be saved looks like a typo against the last valid price of the same
 * product (any supplier): more than double, or less than half. Null when it looks normal or when
 * there is nothing to compare with (no last price, or a free one).
 */
export function priceJump(
  price: number,
  last: number | null | undefined,
): "double" | "half" | null {
  if (!last || !Number.isFinite(price)) return null;
  if (price > last * 2) return "double";
  if (price < last / 2) return "half";
  return null;
}
