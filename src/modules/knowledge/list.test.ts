import assert from "node:assert/strict";
import { test } from "node:test";
import { listQuestions, neighbours, nextStep, overdue } from "./list.ts";

const rows = [
  { status: "open" },
  { status: "open" },
  { status: "applied" },
  { status: "checked" },
];

test("the filter keeps one status and the counts cover all of them", () => {
  const { shown, counts } = listQuestions(rows, "open");
  assert.equal(shown.length, 2);
  assert.deepEqual(counts, { open: 2, decided: 0, applied: 1, checked: 1 });
});

test("without a filter every question is shown", () => {
  assert.equal(listQuestions(rows, undefined).shown.length, 4);
});

test("the neighbours are the previous question and the next open one", () => {
  const all = [
    { position: 1, status: "open" },
    { position: 2, status: "decided" },
    { position: 3, status: "open" },
    { position: 4, status: "open" },
  ];
  assert.equal(neighbours(all, 3).previous?.position, 2);
  assert.equal(neighbours(all, 3).nextOpen?.position, 4);
  assert.equal(neighbours(all, 1).previous, undefined);
  assert.equal(neighbours(all, 2).nextOpen?.position, 3);
  assert.equal(neighbours(all, 4).nextOpen, undefined);
});

test("the next step follows the status; a checked question only has its review", () => {
  assert.match(nextStep("open", null) ?? "", /decisión/);
  assert.match(nextStep("decided", null) ?? "", /aplicó/);
  assert.match(nextStep("applied", null) ?? "", /resultado/);
  assert.equal(nextStep("checked", null), null);
  assert.match(
    nextStep("checked", "2027-01-05") ?? "",
    /revisar el 05\/01\/2027/,
  );
});

test("a review date is overdue only once it has passed", () => {
  assert.equal(overdue("2026-12-06", "2026-12-07"), true);
  assert.equal(overdue("2026-12-07", "2026-12-07"), false);
  assert.equal(overdue(null, "2026-12-07"), false);
});
