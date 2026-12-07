import assert from "node:assert/strict";
import { test } from "node:test";
import { isId } from "./ids.ts";

test("only a well-formed id is an id", () => {
  assert.equal(isId("00000000-0000-0000-0000-000000000000"), true);
  assert.equal(isId("nope"), false);
  assert.equal(isId(""), false);
  assert.equal(isId("1234"), false);
});
