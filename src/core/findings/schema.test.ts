import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findingSchema,
  hypothesisSchema,
  hypothesisStatusSchema,
} from "./schema.ts";

const id = "11111111-1111-4111-8111-111111111111";

test("a finding needs a statement and an evidence level; no hypothesis is null", () => {
  assert.deepEqual(
    findingSchema.parse({
      statement: " Es más denso ",
      evidence_level: "confirmed",
      hypothesis_id: "",
    }),
    {
      statement: "Es más denso",
      evidence_level: "confirmed",
      hypothesis_id: null,
    },
  );
  const rejected = findingSchema.safeParse({
    statement: "",
    evidence_level: "certain",
    hypothesis_id: "",
  });
  assert.equal(rejected.success, false);
  const messages = Object.fromEntries(
    rejected.error?.issues.map((i) => [i.path[0], i.message]) ?? [],
  );
  assert.equal(messages.statement, "Rellena este campo.");
  assert.equal(messages.evidence_level, "Elige una opción.");
});

test("a finding's hypothesis must be an id when given", () => {
  const finding = { statement: "x", evidence_level: "preliminary" };
  assert.equal(
    findingSchema.parse({ ...finding, hypothesis_id: id }).hypothesis_id,
    id,
  );
  assert.equal(
    findingSchema.safeParse({ ...finding, hypothesis_id: "abc" }).error
      ?.issues[0]?.message,
    "Elige una opción.",
  );
});

test("a hypothesis status is one of the five", () => {
  for (const status of [
    "pending",
    "testing",
    "supported",
    "refuted",
    "inconclusive",
  ])
    assert.equal(hypothesisStatusSchema.parse({ status }).status, status);
  assert.equal(
    hypothesisStatusSchema.safeParse({ status: "done" }).success,
    false,
  );
});

test("a hypothesis needs a statement; the rationale is optional", () => {
  assert.deepEqual(
    hypothesisSchema.parse({ statement: " Más cacao ", rationale: "" }),
    { statement: "Más cacao", rationale: null },
  );
  assert.equal(
    hypothesisSchema.safeParse({ statement: "", rationale: "x" }).success,
    false,
  );
});
