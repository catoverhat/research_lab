import assert from "node:assert/strict";
import { test } from "node:test";
import { searchPattern } from "./search.ts";

test("the search ignores accents and case, like the database", () => {
  assert.equal(searchPattern("Optimización"), "%optimizacion%");
  assert.equal(searchPattern("  ÁREA  "), "%area%");
});

test("%, _ and \\ are searched literally", () => {
  assert.equal(searchPattern("100%"), "%100\\%%");
  assert.equal(searchPattern("a_b\\c"), "%a\\_b\\\\c%");
});

test("`*` is not a wildcard of its own", () => {
  assert.equal(searchPattern("a*b"), "%a_b%");
});

test("a blank search is no search", () => {
  assert.equal(searchPattern(""), null);
  assert.equal(searchPattern("   "), null);
});
