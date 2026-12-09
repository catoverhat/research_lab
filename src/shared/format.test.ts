import assert from "node:assert/strict";
import { test } from "node:test";
import {
  byProduct,
  dash,
  date,
  fileSize,
  localDate,
  missing,
  money,
  percent,
  productLabel,
  shortRevision,
  signed,
  unitLabel,
} from "./format.ts";

test("a commit shows short, a version as it is", () => {
  assert.equal(
    shortRevision("0123456789abcdef0123456789abcdef01234567"),
    "0123456",
  );
  assert.equal(shortRevision("v1.2.3"), "v1.2.3");
  assert.equal(shortRevision(null), null);
});

test("a file size in KB below a megabyte, in MB with one decimal above", () => {
  assert.equal(fileSize(350_000), "342 KB");
  assert.equal(fileSize(1_258_291), "1.2 MB");
  assert.equal(fileSize(400), "1 KB");
});

test("a moment shows the day it was in the Dominican Republic, not in UTC", () => {
  // 02:30 UTC on the 7th is still 22:30 on the 6th in Santo Domingo (UTC−4).
  assert.equal(localDate("2026-12-07T02:30:00Z"), "06/12/2026");
  assert.equal(localDate(null), dash);
});

test("differences carry their sign; unknown stays a dash", () => {
  assert.equal(signed(1.5), "+1.5");
  assert.equal(signed(-0.5), "−0.5");
  assert.equal(signed(0), "0");
  assert.equal(signed(null), dash);
  assert.equal(percent(0.25), "+25%");
  assert.equal(percent(-0.1), "−10%");
  assert.equal(percent(null), dash);
});

test("stored days show as dd/mm/yyyy, whatever the server's time zone", () => {
  assert.equal(date("2026-11-27"), "27/11/2026");
  assert.equal(date("2026-01-01"), "01/01/2026");
  assert.equal(date(null), dash);
  assert.equal(date(null, "Sin fecha"), "Sin fecha");
  assert.equal(
    date("not a date"),
    "not a date",
    "an unexpected value is shown, not thrown",
  );
});

test("money keeps the same decimals in every row, so a column lines up", () => {
  assert.equal(money(0.446, "DOP", 4), "RD$0.4460");
  assert.equal(money(2.18234, "DOP", 4), "RD$2.1823");
  assert.equal(money(85, "DOP", 0), "RD$85");
});

test("unknown values are a dash, never zero", () => {
  assert.equal(money(null), dash);
  assert.equal(unitLabel(null), dash);
});

test("ingredients sort by product label: brand, name, numeric size, products missing last", () => {
  const p = (brand: string | null, name: string, package_size = 1) => ({
    products: { brand, name, package_size, unit: "g" },
  });
  const rows = [
    { products: null },
    p("Munné", "Chocolate", 10),
    p("Ángel", "Cacao"),
    p("Munné", "Chocolate", 2),
    p("munné", "Azúcar"),
    p(null, "Zumo"),
  ];
  const names = rows
    .sort(byProduct)
    .map((r) => r.products && `${r.products.brand}/${r.products.name}`);
  assert.deepEqual(names, [
    "Ángel/Cacao",
    "munné/Azúcar",
    "Munné/Chocolate",
    "Munné/Chocolate",
    "null/Zumo",
    null,
  ]);
  assert.deepEqual(
    rows.slice(2, 4).map((r) => r.products?.package_size),
    [2, 10],
  );
});

test("units and counts read naturally", () => {
  assert.equal(unitLabel("unit"), "ud.");
  assert.equal(unitLabel("ml"), "ml");
  assert.equal(
    productLabel({
      brand: null,
      name: "Huevos",
      package_size: 12,
      unit: "unit",
    }),
    "Huevos 12\u00a0ud.",
  );
  assert.equal(missing(1, "precio"), "falta 1 precio");
  assert.equal(missing(3, "precio"), "faltan 3 precios");
});
