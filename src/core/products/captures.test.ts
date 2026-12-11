import assert from "node:assert/strict";
import { test } from "node:test";
import {
  captureFilters,
  captureName,
  captureNotice,
  listCaptures,
  stateOf,
} from "./captures.ts";

const now = Date.parse("2026-12-06T20:00:00Z");
const row = (status: string, created_at = "2026-12-06T19:30:00Z") => ({
  status,
  created_at,
});

test("an upload still going after an hour is incomplete; a recent one is uploading", () => {
  assert.equal(stateOf(row("uploading"), now), "uploading");
  assert.equal(
    stateOf(row("uploading", "2026-12-06T18:59:00Z"), now),
    "incomplete",
  );
  assert.equal(stateOf(row("pending", "2026-12-01T00:00:00Z"), now), "pending");
});

test("a capture is named by its number until it has a name", () => {
  assert.equal(captureName({ name: null, number: 13 }), "Producto 13");
  assert.equal(captureName({ name: "Lemon Bites", number: 13 }), "Lemon Bites");
});

test("the list filters by state and counts each one", () => {
  const rows = [
    row("pending"),
    row("pending"),
    row("uploading", "2026-12-06T10:00:00Z"),
    row("needs_review"),
    row("processed"),
  ];
  const { counts, shown } = listCaptures(rows, "pendientes", now);
  assert.equal(shown.length, 2);
  assert.deepEqual(counts, {
    pendientes: 2,
    incompletas: 1,
    revisar: 1,
    procesadas: 1,
    descartadas: 0,
  });
  assert.equal(listCaptures(rows, undefined, now).shown.length, 5);
  assert.equal(
    captureFilters.parse({ estado: "x" }).estado,
    undefined,
    "an unknown filter shows them all",
  );
});

test("the notice says what waits and what did not finish uploading, or nothing", () => {
  assert.deepEqual(
    captureNotice(
      [
        row("pending"),
        row("pending"),
        row("pending"),
        row("uploading", "2026-12-06T10:00:00Z"),
        row("uploading"),
        row("needs_review"),
      ],
      now,
    ),
    [
      { text: "3 pendientes", warning: false },
      { text: "1 incompleta", warning: true },
      { text: "1 por revisar", warning: false },
    ],
  );
  assert.deepEqual(captureNotice([row("pending")], now), [
    { text: "1 pendiente", warning: false },
  ]);
  assert.equal(captureNotice([row("processed"), row("uploading")], now), null);
});
