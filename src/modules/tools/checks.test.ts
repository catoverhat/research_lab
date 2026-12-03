import assert from "node:assert/strict";
import { test } from "node:test";
import { checksSummary, groupByCriterion, shortRevision } from "./checks.ts";

test("checks are grouped in the criteria's order and empty criteria stay", () => {
  const groups = groupByCriterion([
    { criterion: "fit", n: 1 },
    { criterion: "license", n: 2 },
    { criterion: "fit", n: 3 },
  ]);
  assert.deepEqual(
    groups.map((g) => g.criterion),
    ["license", "maintenance", "footprint", "security", "privacy", "cost", "overlap", "fit"],
  );
  assert.deepEqual(groups.map((g) => g.checks.length), [1, 0, 0, 0, 0, 0, 0, 2]);
});

test("a commit shows short, a version as it is", () => {
  assert.equal(shortRevision("0123456789abcdef0123456789abcdef01234567"), "0123456");
  assert.equal(shortRevision("v1.2.3"), "v1.2.3");
  assert.equal(shortRevision(null), null);
});

test("one check is singular", () => {
  assert.equal(checksSummary({ checks: 1, favorable: 1, unfavorable: 0, blocking: 0, undetermined: 0 }), "1 comprobación · 1 a favor · 0 en contra");
});

test("the checks summary names blocking and undetermined only when there are some", () => {
  assert.equal(checksSummary({ checks: 9, favorable: 3, unfavorable: 6, blocking: 0, undetermined: 0 }), "9 comprobaciones · 3 a favor · 6 en contra");
  assert.equal(
    checksSummary({ checks: 9, favorable: 3, unfavorable: 3, blocking: 1, undetermined: 2 }),
    "9 comprobaciones · 3 a favor · 3 en contra · 1 bloquea · 2 sin determinar",
  );
});
