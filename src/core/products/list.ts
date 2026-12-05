// The product list: search, price filters and order, applied to the rows the page has loaded.
import { z } from "zod";
import { oneOf } from "@/shared/forms";

/** Orders of the list; the first is the default. */
export const productOrder = {
  ingrediente: "Ingrediente, más barato primero",
  nombre: "Nombre (A–Z)",
  reciente: "Precio más reciente",
};

/** Filters by the latest price: none yet, or how many days old it is. */
export const priceFilter = {
  "sin-precio": "Sin precio",
  "7-dias": "Últimos 7 días",
  "30-dias": "Últimos 30 días",
  "mas-30-dias": "Más de 30 días",
  "mas-90-dias": "Más de 90 días",
};
type PriceFilter = keyof typeof priceFilter;
/** The filters in their display order. */
export const priceFilters = Object.keys(priceFilter) as PriceFilter[];

/** The list options in the URL. An unknown value is ignored, as if there were none. */
export const productFilters = z.object({
  q: z.string().max(200).catch(""),
  filtro: oneOf(priceFilter).optional().catch(undefined),
  orden: oneOf(productOrder).catch("ingrediente"),
});

type ListRow = {
  label: string;
  ingredient: string | null;
  unit: string;
  price?: { unit_cost: number | null; observed_on: string | null };
};
type Value = string | number | null | undefined;

const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// numeric: "80 g" before "141.8 g".
const collator = new Intl.Collator("es", { numeric: true });
// Unknown values go last, whatever the direction.
const knownFirst = (a: Value, b: Value) =>
  Number(a == null) - Number(b == null);
const ascending = (a: Value, b: Value) => {
  if (a == null || b == null) return 0;
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : collator.compare(String(a), String(b));
};

const orders = {
  ingrediente: (a: ListRow, b: ListRow) =>
    knownFirst(a.ingredient, b.ingredient) ||
    ascending(a.ingredient, b.ingredient) ||
    // A cost per g and one per ml do not compare: each unit is ranked on its own.
    ascending(a.unit, b.unit) ||
    knownFirst(a.price?.unit_cost, b.price?.unit_cost) ||
    ascending(a.price?.unit_cost, b.price?.unit_cost),
  nombre: (a: ListRow, b: ListRow) => ascending(a.label, b.label),
  reciente: (a: ListRow, b: ListRow) =>
    knownFirst(a.price?.observed_on, b.price?.observed_on) ||
    ascending(b.price?.observed_on, a.price?.observed_on),
};

// Whole days from the price to `today`, the local day ("2026-12-05"): both parse as UTC midnights.
const priceAge = (observedOn: string | null | undefined, today: string) =>
  observedOn == null
    ? null
    : Math.round((Date.parse(today) - Date.parse(observedOn)) / 86_400_000);
const isWithin = (age: number | null, days: number) =>
  age != null && age <= days;
const isOlder = (age: number | null, days: number) => age != null && age > days;

/** A price observed more than 30 days before `today`. */
export const oldPrice = (
  observedOn: string | null | undefined,
  today: string,
) => isOlder(priceAge(observedOn, today), 30);

export function listProducts<T extends ListRow>(
  rows: T[],
  { q, filtro, orden }: z.infer<typeof productFilters>,
  today: string,
) {
  const needle = plain(q.trim());
  const found = needle
    ? rows.filter((r) =>
        plain(`${r.label} ${r.ingredient ?? ""}`).includes(needle),
      )
    : rows;
  const age = (r: ListRow) => priceAge(r.price?.observed_on, today);
  const matches: Record<PriceFilter, (r: ListRow) => boolean> = {
    "sin-precio": (r) => !r.price,
    "7-dias": (r) => isWithin(age(r), 7),
    "30-dias": (r) => isWithin(age(r), 30),
    // The same rule as the "(+30 días)" mark on each row.
    "mas-30-dias": (r) => oldPrice(r.price?.observed_on, today),
    "mas-90-dias": (r) => isOlder(age(r), 90),
  };
  return {
    /** Rows that match the search, before the price filter. */
    found: found.length,
    counts: Object.fromEntries(
      Object.entries(matches).map(([f, match]) => [
        f,
        found.filter(match).length,
      ]),
    ) as Record<PriceFilter, number>,
    shown: (filtro ? found.filter(matches[filtro]) : [...found])
      .sort(orders[orden])
      .map((r) => ({ ...r, old: oldPrice(r.price?.observed_on, today) })),
  };
}
