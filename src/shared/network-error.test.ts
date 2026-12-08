import assert from "node:assert/strict";
import { test } from "node:test";
import { isNetworkError } from "./network-error.ts";

test("fetch failures of each browser are network errors", () => {
  for (const message of [
    "Failed to fetch",
    "NetworkError when attempting to fetch resource.",
    "Load failed",
  ])
    assert.equal(isNetworkError(new TypeError(message)), true);
});

test("a server error or another bug is not", () => {
  assert.equal(isNetworkError(new Error("Failed to fetch")), false);
  assert.equal(
    isNetworkError(
      new Error("An error occurred in the Server Components render."),
    ),
    false,
  );
  assert.equal(isNetworkError(new TypeError("x is not a function")), false);
  assert.equal(isNetworkError("Failed to fetch"), false);
});
