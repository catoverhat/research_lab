import assert from "node:assert/strict";
import { test } from "node:test";
import { decisionSchema } from "./schema.ts";

test("no decision is null; a decision must be one of the recommendations", () => {
  assert.deepEqual(decisionSchema.parse({ decision: "", decided_on: "" }), {
    decision: null,
    decided_on: null,
  });
  assert.deepEqual(
    decisionSchema.parse({ decision: "reject", decided_on: "2026-12-02" }),
    { decision: "reject", decided_on: "2026-12-02" },
  );
  assert.equal(
    decisionSchema.safeParse({ decision: "maybe", decided_on: "" }).success,
    false,
  );
  assert.equal(
    decisionSchema.safeParse({ decision: "adopt", decided_on: "ayer" }).success,
    false,
  );
});
