import assert from "node:assert/strict";
import { test } from "node:test";
import { byTool } from "./current.ts";

const ev = (
  id: string,
  tool_id: string,
  status: string,
  evaluated_on: string | null = null,
) => ({ id, tool_id, status, evaluated_on });

test("the current evaluation is the most recent completed, even with a planned one", () => {
  const [lint] = byTool([
    ev("planned", "lint", "planned"),
    ev("old", "lint", "completed", "2026-06-18"),
    ev("new", "lint", "completed", "2026-11-20"),
  ]);
  assert.equal(lint?.current.id, "new");
  assert.deepEqual(
    lint?.others.map((e) => e.id),
    ["old", "planned"],
  );
});

test("without a completed one, a planned one; without either, a cancelled one", () => {
  const tools = byTool([
    ev("cancelled", "a", "cancelled"),
    ev("planned", "a", "planned"),
    ev("only-cancelled", "b", "cancelled"),
  ]);
  assert.deepEqual(
    tools.map((t) => t.current.id),
    ["planned", "only-cancelled"],
  );
});

test("tools with a completed evaluation come first, the most recent first", () => {
  const tools = byTool([
    ev("p", "planned-only", "planned"),
    ev("o", "older", "completed", "2026-07-01"),
    ev("n", "newer", "completed", "2026-12-01"),
  ]);
  assert.deepEqual(
    tools.map((t) => t.current.tool_id),
    ["newer", "older", "planned-only"],
  );
});
