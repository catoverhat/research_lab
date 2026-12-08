import assert from "node:assert/strict";
import { test } from "node:test";
import { priceJump } from "./price-check.ts";

test("priceJump: asks only for more than double or less than half", () => {
  assert.equal(priceJump(260.01, 130), "double");
  assert.equal(priceJump(260, 130), null, "exactly double is not more");
  assert.equal(priceJump(64.99, 130), "half");
  assert.equal(priceJump(65, 130), null, "exactly half is not less");
  assert.equal(priceJump(130, 130), null);
  assert.equal(priceJump(0, 130), "half", "a free price is a jump");
});

test("priceJump: nothing to compare with, nothing to ask", () => {
  assert.equal(priceJump(1300, null), null);
  assert.equal(priceJump(1300, undefined), null);
  assert.equal(priceJump(1300, 0), null);
  assert.equal(priceJump(Number.NaN, 130), null);
});
