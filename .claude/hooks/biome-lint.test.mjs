import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lint, lintTarget } from "./biome-lint.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("only project files of a type Biome lints are checked", () => {
  assert.equal(
    lintTarget(join(root, "src", "shared", "ui", "label.tsx"), root),
    join("src", "shared", "ui", "label.tsx"),
  );
  assert.equal(
    lintTarget(join(root, "src", "app", "globals.css"), root),
    join("src", "app", "globals.css"),
  );
  assert.equal(
    lintTarget(join(root, "README.md"), root),
    null,
    "Markdown is not linted",
  );
  assert.equal(
    lintTarget(join(root, "supabase", "migrations", "x.sql"), root),
    null,
    "SQL is not linted",
  );
  assert.equal(
    lintTarget(join(root, "..", "other-repo", "a.ts"), root),
    null,
    "outside the project",
  );
  assert.equal(lintTarget(undefined, root), null);
});

test("a clean file has no diagnostics", () => {
  assert.equal(lint(join("src", "shared", "ui", "label.tsx"), root), null);
});
