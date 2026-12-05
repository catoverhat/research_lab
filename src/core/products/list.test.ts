import assert from "node:assert/strict";
import { test } from "node:test";
import { listProducts, oldPrice, productFilters } from "./list.ts";

const row = (
  label: string,
  ingredient: string | null,
  unit_cost?: number,
  observed_on?: string,
  unit = "g",
) => ({
  label,
  ingredient,
  unit,
  price:
    unit_cost == null
      ? undefined
      : { unit_cost, observed_on: observed_on ?? null },
});
const rows = [
  row("Valorcao 250 g", "Preparado de chocolate", 0.92, "2026-11-28"),
  row("Munné Cocoa 453.6 g", "Cacao en polvo", 1.23, "2026-11-04"),
  row("Maicena Duryea 425 g", "Fécula de maíz", 0.33, "2026-11-05"),
  row("Cocoa Amarga 200 g", "Cacao en polvo", 0.8, "2026-11-26"),
  row("Papel vegetal 25 ud.", null),
];
const today = "2026-12-05";
const list = (params: Record<string, string>) =>
  listProducts(rows, productFilters.parse(params), today);
const labels = (params: Record<string, string>) =>
  list(params).shown.map((r) => r.label);

test("unknown options are ignored: all products, by ingredient", () => {
  assert.deepEqual(productFilters.parse({ filtro: "x", orden: "y" }), {
    q: "",
    filtro: undefined,
    orden: "ingrediente",
  });
});

test("by default, ingredients A–Z and the cheapest first; no ingredient last", () => {
  assert.deepEqual(labels({}), [
    "Cocoa Amarga 200 g",
    "Munné Cocoa 453.6 g",
    "Maicena Duryea 425 g",
    "Valorcao 250 g",
    "Papel vegetal 25 ud.",
  ]);
});

test("within an ingredient, a cost per g is never ranked against one per ml", () => {
  const leche = [
    row("Leche 1,000 ml", "Leche", 0.09, "2026-11-26", "ml"),
    row("Leche en polvo 400 g", "Leche", 0.5, "2026-11-26"),
    row("Leche 500 ml", "Leche", 0.12, "2026-11-26", "ml"),
  ];
  assert.deepEqual(
    listProducts(leche, productFilters.parse({}), today).shown.map(
      (r) => r.label,
    ),
    ["Leche en polvo 400 g", "Leche 1,000 ml", "Leche 500 ml"],
  );
});

test("by name A–Z, or the newest price first with no price last", () => {
  assert.deepEqual(labels({ orden: "nombre" }), [
    "Cocoa Amarga 200 g",
    "Maicena Duryea 425 g",
    "Munné Cocoa 453.6 g",
    "Papel vegetal 25 ud.",
    "Valorcao 250 g",
  ]);
  assert.deepEqual(
    labels({ orden: "reciente" }).at(-1),
    "Papel vegetal 25 ud.",
  );
  assert.deepEqual(labels({ orden: "reciente" }).at(-2), "Munné Cocoa 453.6 g");
});

test("the search ignores case and accents and also looks at the ingredient", () => {
  assert.deepEqual(labels({ q: "FECULA" }), ["Maicena Duryea 425 g"]);
  assert.deepEqual(labels({ q: "  munné " }), ["Munné Cocoa 453.6 g"]);
});

test("filters by the latest price's age; each limit belongs to «últimos»", () => {
  // Valorcao is exactly 7 days old, Maicena exactly 30, Munné 31.
  assert.deepEqual(labels({ filtro: "7-dias" }), ["Valorcao 250 g"]);
  assert.deepEqual(labels({ filtro: "30-dias" }), [
    "Cocoa Amarga 200 g",
    "Maicena Duryea 425 g",
    "Valorcao 250 g",
  ]);
  assert.deepEqual(labels({ filtro: "mas-30-dias" }), ["Munné Cocoa 453.6 g"]);
  assert.deepEqual(labels({ filtro: "mas-90-dias" }), []);
  assert.deepEqual(labels({ filtro: "sin-precio" }), ["Papel vegetal 25 ud."]);
  // The "(+30 días)" mark on a row follows the same rule.
  assert.equal(oldPrice("2026-11-05", today), false);
  assert.equal(oldPrice("2026-11-04", today), true);
  assert.equal(oldPrice(null, today), false);
  assert.deepEqual(
    list({})
      .shown.filter((r) => r.old)
      .map((r) => r.label),
    ["Munné Cocoa 453.6 g"],
  );
});

test("each filter is counted over the search", () => {
  assert.deepEqual(list({}).counts, {
    "sin-precio": 1,
    "7-dias": 1,
    "30-dias": 3,
    "mas-30-dias": 1,
    "mas-90-dias": 0,
  });
  const cacao = list({ q: "cacao" });
  assert.equal(cacao.found, 2);
  assert.deepEqual(cacao.counts, {
    "sin-precio": 0,
    "7-dias": 0,
    "30-dias": 1,
    "mas-30-dias": 1,
    "mas-90-dias": 0,
  });
});
