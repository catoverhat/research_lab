import assert from "node:assert/strict";
import { test } from "node:test";
import { fitWithin, photoName } from "./capture-photo.ts";

test("a photo is reduced to 2048 px on its long side, keeping its proportions", () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 2048, height: 1536 });
  assert.deepEqual(fitWithin(3024, 4032), { width: 1536, height: 2048 });
  assert.deepEqual(
    fitWithin(1200, 1600),
    { width: 1200, height: 1600 },
    "a smaller photo is not enlarged",
  );
});

test("each slot has its file name, with the extension of its type", () => {
  assert.equal(photoName(0, "image/jpeg"), "foto-1.jpg");
  assert.equal(photoName(2, "image/heic"), "foto-3.heic");
  assert.equal(
    photoName(1, "image/gif"),
    null,
    "a type the bucket refuses has no name",
  );
});
