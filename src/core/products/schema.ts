import { z } from "zod";
import { texts } from "@/shared/ui/field-messages";
import {
  nonNegativeNumber,
  oneOf,
  optionalBoolean,
  optionalText,
  positiveNumber,
  requiredId,
  requiredText,
} from "@/shared/forms";

export const units = { g: "g", ml: "ml", unit: "ud." };

export const productSchema = z.object({
  brand: optionalText,
  name: requiredText,
  package_size: positiveNumber,
  unit: oneOf(units),
  // Ingredient name; created on the fly when it doesn't exist yet.
  ingredient: optionalText,
  barcode: optionalText,
  notes: optionalText,
});

/**
 * True when the product has prices or appears in recipes (`product_prices(count)` and the `formulation_ingredients` rows).
 * The database keeps such a product's size and unit; the UI uses this mirror only to show them as fixed.
 */
export const productInUse = (p: {
  product_prices: { count: number }[];
  formulation_ingredients: unknown[];
}) => (p.product_prices[0]?.count ?? 0) + p.formulation_ingredients.length > 0;

// A product capture's optional fields (docs/product-capture.md); the photos go straight to the bucket.
const shortText = (max: number) =>
  optionalText.pipe(z.string().max(max, `Hasta ${max} caracteres`).nullable());
export const captureSchema = z.object({
  name: shortText(120),
  supplier: shortText(120),
  notes: shortText(500),
});

// No currency field: the database only accepts DOP for now (check product_prices_currency_dop).
// No source URL: a shop's page changes or disappears, so it adds nothing later (decided 2026-12-06).
export const priceSchema = z.object({
  price: nonNegativeNumber,
  observed_on: z.iso.date(texts.badDate),
  // Supplier name; created on the fly when it doesn't exist yet.
  supplier: optionalText,
  in_stock: optionalBoolean,
  notes: optionalText,
});

// A wrong price is voided with its reason; the database sets the date (trigger guard_price_void).
export const voidPriceSchema = z.object({ void_reason: requiredText });

export const renameSupplierSchema = z.object({ name: requiredText });
// The supplier to keep; the one that goes is bound in the action.
export const mergeSuppliersSchema = z.object({ into: requiredId });
