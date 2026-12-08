import assert from "node:assert/strict";
import { test } from "node:test";
import { parseForm } from "@/shared/forms";
import { experimentSchema, isRecorded, newExperimentSchema } from "./schema.ts";

const id = "11111111-1111-4111-8111-111111111111";
const form = (fields: Record<string, string>) =>
  Object.entries(fields).reduce((f, [k, v]) => {
    f.set(k, v);
    return f;
  }, new FormData());
const experiment = {
  hypothesis_id: "",
  status: "planned",
  performed_on: "",
  conditions: "",
  observations: "",
};
const needsDate = "Un experimento realizado o fallido necesita fecha.";

test("a completed or failed experiment needs a date, on the date field", () => {
  for (const status of ["completed", "failed"]) {
    const { state } = parseForm(
      newExperimentSchema,
      form({ ...experiment, formulation_id: id, status }),
    );
    assert.deepEqual(state?.fieldErrors?.performed_on, [needsDate]);
  }
});

test("a planned or cancelled experiment needs no date; a recorded one passes with it", () => {
  for (const status of ["planned", "cancelled"])
    assert.equal(
      newExperimentSchema.safeParse({
        ...experiment,
        formulation_id: id,
        status,
      }).success,
      true,
    );
  const { data } = parseForm(
    newExperimentSchema,
    form({
      ...experiment,
      formulation_id: id,
      status: "completed",
      performed_on: "2026-11-27",
    }),
  );
  assert.equal(data?.performed_on, "2026-11-27");
});

test("editing an experiment applies the same date rule and nulls blanks", () => {
  assert.equal(
    experimentSchema.safeParse({
      ...experiment,
      baseline_experiment_id: "",
      status: "failed",
    }).success,
    false,
  );
  const parsed = experimentSchema.parse({
    ...experiment,
    baseline_experiment_id: "",
  });
  assert.equal(parsed.baseline_experiment_id, null);
  assert.equal(parsed.conditions, null);
  assert.equal(
    experimentSchema.parse({ ...experiment, baseline_experiment_id: id })
      .baseline_experiment_id,
    id,
  );
});

test("a new experiment needs its recipe, a valid date and a known status", () => {
  assert.equal(newExperimentSchema.safeParse(experiment).success, false);
  const messages = Object.fromEntries(
    newExperimentSchema
      .safeParse({
        ...experiment,
        formulation_id: id,
        status: "done",
        performed_on: "27/11/2026",
      })
      .error?.issues.map((i) => [i.path[0], i.message]) ?? [],
  );
  assert.equal(messages.status, "Elige una opción.");
  assert.equal(messages.performed_on, "Escribe una fecha completa.");
});

test("only completed and failed count as recorded", () => {
  assert.equal(isRecorded("completed"), true);
  assert.equal(isRecorded("failed"), true);
  assert.equal(isRecorded("planned"), false);
  assert.equal(isRecorded("cancelled"), false);
});
