import assert from "node:assert/strict";
import { test } from "node:test";
import {
  githubRepo,
  isCommitSha,
  isLower,
  normaliseTag,
  sqlString,
} from "./latest-versions.mjs";

test("normaliseTag extracts the version and keeps v only if the evaluation has it", () => {
  assert.equal(normaliseTag("v4.15.0", "4.14.1"), "4.15.0");
  assert.equal(normaliseTag("4.15.0", "v4.14.1"), "v4.15.0");
  assert.equal(normaliseTag("@biomejs/biome@2.6.10", null), "2.6.10");
  assert.equal(normaliseTag("v1.0.0-rc.1", null), "1.0.0-rc.1");
  assert.equal(normaliseTag("nightly", null), null);
});

test("isCommitSha only accepts 40 hex characters", () => {
  assert.equal(isCommitSha("d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8"), true);
  assert.equal(isCommitSha("d94baf8"), false);
  assert.equal(isCommitSha("3.5.0"), false);
  assert.equal(isCommitSha(null), false);
});

test("sqlString doubles quotes", () => {
  assert.equal(sqlString("it's"), "'it''s'");
});

test("githubRepo reads owner/repo and, for /tree/, the branch and path", () => {
  assert.deepEqual(githubRepo("https://github.com/a/b/tree/main/x/y"), {
    repo: "a/b",
    branch: "main",
    path: "x/y",
  });
  assert.deepEqual(githubRepo("https://github.com/a/b.git"), {
    repo: "a/b",
    branch: null,
    path: null,
  });
  assert.equal(githubRepo("https://www.npmjs.com/package/x"), null);
  assert.equal(githubRepo(null), null);
});

test("isLower compares versions part by part", () => {
  assert.equal(isLower("0.1.26", "1.65.2"), true);
  assert.equal(isLower("1.66.0", "1.65.2"), false);
  assert.equal(isLower("1.9.0", "1.10.0"), true);
  assert.equal(isLower("1.65.2", "v1.65.2"), false);
  assert.equal(isLower("3.6.0", null), false);
  assert.equal(
    isLower("1.0.0", "d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8"),
    false,
  );
});
