import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dash,
  date,
  missing,
  money,
  percent,
  productLabel,
  signed,
  unitLabel,
} from "./format.ts";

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
