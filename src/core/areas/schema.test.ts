import assert from "node:assert/strict";
import { test } from "node:test";
import { areaSchema, renameAreaSchema } from "./schema.ts";

test("an area needs a name; the notes are optional and a blank becomes null", () => {
  assert.deepEqual(areaSchema.parse({ name: "  Cocina ", notes: "  " }), {
    name: "Cocina",
    notes: null,
  });
  const rejected = areaSchema.safeParse({ name: "   ", notes: "" });
  assert.equal(rejected.success, false);
  assert.equal(rejected.error?.issues[0]?.message, "Rellena este campo.");
  assert.deepEqual(rejected.error?.issues[0]?.path, ["name"]);
});

test("renaming takes only the name", () => {
  assert.deepEqual(renameAreaSchema.parse({ name: "Hogar", notes: "x" }), {
    name: "Hogar",
  });
  assert.equal(renameAreaSchema.safeParse({ name: "" }).success, false);
});
