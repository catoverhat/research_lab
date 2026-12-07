import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applicationSchema,
  decisionSchema,
  outcomeSchema,
  questionFilters,
} from "./schema.ts";

const none = "00000000-0000-4000-8000-000000000000";

test("no decision is null; a decision needs its date", () => {
  assert.deepEqual(
    decisionSchema.parse({
      chosen_option_id: "",
      decision: "",
      decided_on: "",
      review_on: "",
    }),
    {
      chosen_option_id: null,
      decision: null,
      decided_on: null,
      review_on: null,
    },
  );
  assert.equal(
    decisionSchema.safeParse({
      chosen_option_id: "",
      decision: "Usar dos botones",
      decided_on: "",
      review_on: "",
    }).success,
    false,
  );
});

test("an option without a decision is accepted: the action drops it", () => {
  assert.equal(
    decisionSchema.safeParse({
      chosen_option_id: none,
      decision: "",
      decided_on: "",
      review_on: "",
    }).success,
    true,
  );
});

test("the application and the outcome ask for what and when", () => {
  assert.equal(
    applicationSchema.safeParse({ applied_in: "", applied_on: "2026-12-07" })
      .success,
    false,
  );
  assert.equal(
    applicationSchema.safeParse({ applied_in: "Captura", applied_on: "" })
      .success,
    false,
  );
  assert.deepEqual(
    outcomeSchema.parse({
      outcome: "partial",
      outcome_notes: "",
      checked_on: "2026-12-08",
    }),
    { outcome: "partial", outcome_notes: null, checked_on: "2026-12-08" },
  );
  assert.equal(
    outcomeSchema.safeParse({
      outcome: "maybe",
      outcome_notes: "",
      checked_on: "2026-12-08",
    }).success,
    false,
  );
});

test("an outcome not chosen says what to do", () => {
  const r = outcomeSchema.safeParse({
    outcome: "",
    outcome_notes: "",
    checked_on: "2026-12-08",
  });
  assert.equal(r.error?.issues[0]?.message, "Elige el resultado.");
});

test("an unknown status in the URL is ignored", () => {
  assert.equal(questionFilters.parse({ estado: "open" }).estado, "open");
  assert.equal(questionFilters.parse({ estado: "x" }).estado, undefined);
});
