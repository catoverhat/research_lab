import { oneOf } from "@/shared/forms";

export type PriceRow = {
  observed_on: string | null;
  supplier: string | null;
  price: number | null;
};
export type PriceSeries = {
  name: string;
  points: { day: string; value: number }[];
};

/**
 * One series per supplier (alphabetical, so a supplier keeps its color), each with the latest
 * price of every day, oldest day first. `history` comes newest first, as the price views order it,
 * so the first price seen for a day is the latest one (same rule as v_product_unit_cost).
 */
export function priceSeries(history: PriceRow[]): PriceSeries[] {
  const bySupplier = new Map<string, Map<string, number>>();
  for (const h of history) {
    if (!h.observed_on || h.price == null) continue;
    const name = h.supplier ?? "Sin proveedor";
    const days = bySupplier.get(name) ?? new Map<string, number>();
    if (!days.has(h.observed_on)) days.set(h.observed_on, h.price);
    bySupplier.set(name, days);
  }
  return [...bySupplier]
    .sort(([a], [b]) => a.localeCompare(b, "es"))
    .map(([name, days]) => ({
      name,
      points: [...days]
        .map(([day, value]) => ({ day, value }))
        .sort((a, b) => a.day.localeCompare(b.day)),
    }));
}

/** Ranges of the price history, as price trackers offer them (prices change slowly). */
export const priceRange = {
  "1-mes": "1 mes",
  "3-meses": "3 meses",
  "6-meses": "6 meses",
  "12-meses": "1 año",
  todo: "Todo",
};
type PriceRange = keyof typeof priceRange;
// shortcut: a month is 30 days and a year 365, so a range can be a day off; use calendar months if that ever matters.
const rangeDays: Record<PriceRange, number> = {
  "1-mes": 30,
  "3-meses": 90,
  "6-meses": 180,
  "12-meses": 365,
  todo: Number.POSITIVE_INFINITY,
};

/** The range in the URL; an unknown value shows the whole history. */
export const priceRangeParam = oneOf(priceRange).catch("todo");

/** The prices observed in the last days of `range`, counting back from `today` (a stored day, "2026-12-05"). */
export function inRange<T extends { observed_on: string | null }>(
  history: T[],
  range: PriceRange,
  today: string,
) {
  if (range === "todo") return history;
  const from = new Date(Date.parse(today) - rangeDays[range] * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return history.filter((h) => h.observed_on != null && h.observed_on >= from);
}

/** A trend needs at least two different days; one day is a table, not a line. */
export const hasTrend = (series: PriceSeries[]) =>
  new Set(series.flatMap((s) => s.points.map((p) => p.day))).size >= 2;
