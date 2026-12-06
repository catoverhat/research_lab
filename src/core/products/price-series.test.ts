import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasTrend,
  inRange,
  priceRangeParam,
  priceSeries,
} from "./price-series.ts";

// Newest first, as v_price_history is read (observed_on desc, created_at desc).
const history = [
  { observed_on: "2026-11-27", supplier: "Nacional", price: 99 },
  { observed_on: "2026-11-27", supplier: "Nacional", price: 125.5 },
  { observed_on: "2026-11-20", supplier: "Bravo", price: 110 },
  { observed_on: "2026-11-20", supplier: "Nacional", price: 120 },
  { observed_on: null, supplier: "Nacional", price: 1 },
  { observed_on: "2026-11-19", supplier: null, price: null },
];

test("one series per supplier, alphabetical, with the latest price of each day", () => {
  assert.deepEqual(priceSeries(history), [
    { name: "Bravo", points: [{ day: "2026-11-20", value: 110 }] },
    {
      name: "Nacional",
      points: [
        { day: "2026-11-20", value: 120 },
        { day: "2026-11-27", value: 99 },
      ],
    },
  ]);
});

test("a range keeps the prices of its last days, its first day included", () => {
  const days = [
    "2026-12-05",
    "2026-11-05",
    "2026-11-04",
    "2025-12-05",
    "2025-12-04",
    null,
  ];
  const kept = (range: string) =>
    inRange(
      days.map((observed_on) => ({ observed_on })),
      priceRangeParam.parse(range),
      "2026-12-05",
    ).map((h) => h.observed_on);
  assert.deepEqual(kept("1-mes"), ["2026-12-05", "2026-11-05"]);
  assert.deepEqual(kept("12-meses"), days.slice(0, 4));
  assert.deepEqual(kept("todo"), days);
  assert.deepEqual(kept("7-dias"), days, "an unknown range shows everything");
  assert.equal(priceRangeParam.parse(undefined), "todo");
});

test("a trend needs two different days", () => {
  assert.equal(hasTrend(priceSeries(history)), true);
  assert.equal(hasTrend(priceSeries(history.slice(0, 2))), false);
  assert.equal(hasTrend([]), false);
});
