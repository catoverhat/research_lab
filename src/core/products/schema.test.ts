import assert from "node:assert/strict";
import { test } from "node:test";
import { captureSchema, priceSchema, productInUse } from "./schema.ts";

test("a capture's fields are optional: blanks are null, long text is refused", () => {
  assert.deepEqual(
    captureSchema.parse({ name: " ", supplier: "", notes: "" }),
    {
      name: null,
      supplier: null,
      notes: null,
    },
  );
  assert.equal(
    captureSchema.safeParse({ name: "x".repeat(121), supplier: "", notes: "" })
      .success,
    false,
  );
});

const price = {
  price: "125.50",
  observed_on: "2026-11-27",
  supplier: "",
  in_stock: "",
  notes: "",
};

test("a price takes no currency from the form (the column default, DOP, applies)", () => {
  const parsed = priceSchema.parse({ ...price, currency: "USD" });
  assert.equal("currency" in parsed, false);
  assert.equal(parsed.price, 125.5);
  assert.equal(parsed.supplier, null);
});

test("a price keeps no source URL: a shop's page changes or disappears", () => {
  const parsed = priceSchema.parse({
    ...price,
    source_url: "https://example.com/p",
  });
  assert.equal("source_url" in parsed, false);
});

test("a product is in use when it has prices or appears in recipes", () => {
  const counts = (prices: number, recipes: number) => ({
    product_prices: [{ count: prices }],
    formulation_ingredients: Array.from({ length: recipes }, () => ({})),
  });
  assert.equal(productInUse(counts(0, 0)), false);
  assert.equal(productInUse(counts(2, 0)), true);
  assert.equal(productInUse(counts(0, 1)), true);
  assert.equal(
    productInUse({ product_prices: [], formulation_ingredients: [] }),
    false,
  );
});
