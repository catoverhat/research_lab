import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checksBreakdown,
  checksSummary,
  criterionSummary,
  groupByCriterion,
  undeterminedOnly,
} from "./checks.ts";

test("a criterion counts as undetermined only when none of its checks has a result", () => {
  assert.equal(
    undeterminedOnly([
      { criterion: "license", result: null },
      { criterion: "license", result: null },
      { criterion: "fit", result: null },
      { criterion: "fit", result: "favorable" },
      { criterion: "cost", result: "blocking" },
    ]),
    1,
  );
  assert.equal(undeterminedOnly([]), 0);
});

test("checks are grouped in the criteria's order and empty criteria stay", () => {
  const groups = groupByCriterion([
    { criterion: "fit", n: 1 },
    { criterion: "license", n: 2 },
    { criterion: "fit", n: 3 },
  ]);
  assert.deepEqual(
    groups.map((g) => g.criterion),
    [
      "license",
      "maintenance",
      "footprint",
      "security",
      "privacy",
      "cost",
      "overlap",
      "fit",
    ],
  );
  assert.deepEqual(
    groups.map((g) => g.checks.length),
    [1, 0, 0, 0, 0, 0, 0, 2],
  );
});

test("the breakdown under the total", () => {
  assert.equal(
    checksBreakdown({
      favorable: 7,
      unfavorable: 3,
      blocking: 2,
      undetermined: 1,
    }),
    "7 a favor · 3 en contra · 2 bloquean · 1 sin determinar",
  );
});

test("the table summary starts with the count", () => {
  assert.equal(
    checksSummary({
      checks: 1,
      favorable: 1,
      unfavorable: 0,
      blocking: 0,
      undetermined: 0,
    }),
    "1 · 1 a favor · 0 en contra",
  );
});

test("the checks summary names blocking and undetermined only when there are some", () => {
  assert.equal(
    checksSummary({
      checks: 9,
      favorable: 3,
      unfavorable: 6,
      blocking: 0,
      undetermined: 0,
    }),
    "9 · 3 a favor · 6 en contra",
  );
  assert.equal(
    checksSummary({
      checks: 9,
      favorable: 3,
      unfavorable: 3,
      blocking: 1,
      undetermined: 2,
    }),
    "9 · 3 a favor · 3 en contra · 1 bloquea · 2 sin determinar",
  );
});

test("each criterion summarises its own checks, or says it was not checked", () => {
  assert.equal(criterionSummary([]), "Sin comprobar");
  assert.equal(
    criterionSummary([{ result: "favorable" }]),
    "1 comprobación · 1 a favor",
  );
  assert.equal(
    criterionSummary([
      { result: "favorable" },
      { result: "unfavorable" },
      { result: null },
      { result: "blocking" },
    ]),
    "4 comprobaciones · 1 a favor · 1 en contra · 1 bloquea · 1 sin determinar",
  );
  assert.equal(
    criterionSummary([{ result: "blocking" }, { result: "blocking" }]),
    "2 comprobaciones · 2 bloquean",
  );
});
