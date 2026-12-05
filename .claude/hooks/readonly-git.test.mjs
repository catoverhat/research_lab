import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { blockReason } from "./readonly-git.mjs";

test("read-only git commands pass", () => {
  for (const c of [
    "git log --oneline -10",
    'git log --format="%h %ad %s" --date=short -- supabase/migrations',
    "git show 2f800b2 --stat",
    "git blame -L 10,20 src/shared/ui/form.tsx",
    "git diff HEAD~1 -- docs/scales.md",
    "git diff --output-indicator-new=+ HEAD",
    "git status --short",
    'git grep -n "DeleteButton"',
    "git ls-files supabase/tests",
  ])
    assert.equal(blockReason(c), null, c);
});

test("anything that could change something is blocked", () => {
  for (const c of [
    "rm -rf src",
    "git commit -m x",
    "git push",
    "git checkout -- CLAUDE.md",
    "git reset --hard",
    "git -c core.pager=sh log",
    "GIT_PAGER=sh git log",
    "git log; rm -rf src",
    "git log && touch x",
    "git log | tee x.txt",
    "git status > x.txt",
    "git show $(echo HEAD)",
    "git show `echo HEAD`",
    "git log\nrm x",
    "git diff --output=x.patch",
    "git log -p --output x.patch",
    "git diff --ext-diff",
    "git grep --open-files-in-pager=vim foo",
    "git grep -iO foo",
    "",
    undefined,
  ])
    assert.ok(blockReason(c), String(c));
});

test("as a hook: exit 2 with the reason when blocked, 0 when allowed, 2 on bad input", () => {
  const hook = fileURLToPath(new URL("./readonly-git.mjs", import.meta.url));
  const run = (input) =>
    spawnSync(process.execPath, [hook], { input, encoding: "utf8" });
  const bash = (command) =>
    JSON.stringify({ tool_name: "Bash", tool_input: { command } });

  const blocked = run(bash("git status > x.txt"));
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /^Explore es de solo lectura: /);
  assert.equal(run(bash("git log --oneline -3")).status, 0);
  assert.equal(
    run(JSON.stringify({ tool_name: "Read", tool_input: { file_path: "x" } }))
      .status,
    0,
  );
  assert.equal(run("not json").status, 2, "fails closed");
});
