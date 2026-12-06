import assert from "node:assert/strict";
import { test } from "node:test";
import { cn } from "./cn.ts";

test("the last color wins over an earlier one", () => {
  assert.equal(
    cn("text-xs text-on-surface-variant", "text-error"),
    "text-xs text-error",
  );
});

test("a size and a color do not clash", () => {
  assert.equal(cn("text-sm", "text-primary"), "text-sm text-primary");
});

test("background and border colors are separate groups", () => {
  assert.equal(
    cn("border-primary bg-primary", "border-error bg-surface-container-lowest"),
    "border-error bg-surface-container-lowest",
  );
  assert.equal(
    cn("border border-outline", "border-error"),
    "border border-error",
  );
});

test("a padding from the caller replaces the component's", () => {
  assert.equal(cn("px-4 py-2", "px-3"), "py-2 px-3");
});

test("variants such as print:hidden are kept, falsy values are dropped", () => {
  assert.equal(
    cn("flex", false && "hidden", undefined, "print:hidden"),
    "flex print:hidden",
  );
});
