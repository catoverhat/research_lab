import assert from "node:assert/strict";
import { test } from "node:test";
import { parseForm } from "@/shared/forms";
import {
  formulationSchema,
  ingredientSchema,
  ingredientUpdateSchema,
  newFormulationSchema,
} from "./schema.ts";

const id = "11111111-1111-4111-8111-111111111111";
const form = (fields: Record<string, string>) =>
  Object.entries(fields).reduce((f, [k, v]) => {
    f.set(k, v);
    return f;
  }, new FormData());
const recipe = {
  name: "",
  status: "draft",
  servings: "",
  serving_size: "",
  serving_unit: "",
  instructions: "",
  notes: "",
};
const pairError =
  "Indica el tamaño de la ración y su unidad, o ninguno de los dos.";

test("a serving size without a unit, or a unit without a size, is rejected on the size field", () => {
  for (const half of [{ serving_size: "250" }, { serving_unit: "g" }]) {
    const { state } = parseForm(
      formulationSchema,
      form({ ...recipe, ...half }),
    );
    assert.deepEqual(state?.fieldErrors?.serving_size, [pairError]);
  }
});

test("a serving size with its unit, or neither, is accepted; blanks become null", () => {
  assert.deepEqual(formulationSchema.parse(recipe), {
    name: null,
    status: "draft",
    servings: null,
    serving_size: null,
    serving_unit: null,
    instructions: null,
    notes: null,
  });
  const sized = formulationSchema.parse({
    ...recipe,
    serving_size: "250",
    serving_unit: "ml",
  });
  assert.equal(sized.serving_size, 250);
  assert.equal(sized.serving_unit, "ml");
});

test("servings and serving size must be positive; the unit must be a known one", () => {
  const messages = Object.fromEntries(
    formulationSchema
      .safeParse({
        ...recipe,
        status: "gone",
        servings: "0",
        serving_size: "-1",
        serving_unit: "kg",
      })
      .error?.issues.map((i) => [i.path[0], i.message]) ?? [],
  );
  assert.equal(messages.status, "Elige una opción.");
  assert.equal(messages.servings, "Escribe un número mayor que 0.");
  assert.equal(messages.serving_size, "Escribe un número mayor que 0.");
  assert.ok(messages.serving_unit);
});

test("a new recipe needs a code and follows the same serving rule", () => {
  assert.equal(newFormulationSchema.safeParse(recipe).success, false);
  assert.equal(
    newFormulationSchema.parse({ ...recipe, code: " CH-1 " }).code,
    "CH-1",
  );
  assert.equal(
    newFormulationSchema.safeParse({
      ...recipe,
      code: "CH-1",
      serving_size: "250",
    }).success,
    false,
  );
});

test("an ingredient needs a product and a quantity above 0; the update takes no product", () => {
  assert.deepEqual(
    ingredientSchema.parse({ product_id: id, quantity: "12.5", notes: "" }),
    { product_id: id, quantity: 12.5, notes: null },
  );
  const messages = Object.fromEntries(
    ingredientSchema
      .safeParse({ product_id: "", quantity: "0", notes: "" })
      .error?.issues.map((i) => [i.path[0], i.message]) ?? [],
  );
  assert.equal(messages.product_id, "Elige una opción.");
  assert.equal(messages.quantity, "Escribe un número mayor que 0.");
  assert.deepEqual(
    ingredientUpdateSchema.parse({ product_id: id, quantity: "3", notes: "x" }),
    { quantity: 3, notes: "x" },
  );
});
