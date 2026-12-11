// Finds the latest published version of each tool of an owner and writes the data fix (a PL/pgSQL body)
// that stores it in public.tools.latest_version and latest_checked_on (docs/design/tools-project-plan.md, D8).
// The stored value is the same kind of reference the tool's evaluations use, so the app can compare them:
//   - evaluated revision is a full commit SHA: the latest commit of the repo's default branch;
//   - otherwise: the latest release (or newest tag), reduced to its version number, with a leading "v"
//     only if the evaluated revision has one. Tools with no completed evaluation use this form too.
// Only GitHub repos are looked up. Only public repo names leave the machine. It never applies anything:
// it only READS the database (supabase db query) and GitHub (gh), and writes the body file.
//
//   node research/tools/latest-versions.mjs <owner-uuid> <body.sql> [--remote]
//   node research/run-as-owner.mjs <owner-uuid> <body.sql> <out.sql> --dry-run     (then without --dry-run)
//   pnpm exec supabase db query --file <out.sql>                   (local)
//   pnpm exec supabase db query --file <out.sql> --remote --yes    (hosted, after approval)
//
// --remote only makes the read target the hosted database.
import { execFileSync, execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const isCommitSha = (revision) => /^[0-9a-f]{40}$/.test(revision ?? "");

// "v4.15.0" -> "4.15.0", "@biomejs/biome@2.6.10" -> "2.6.10"; null if the tag has no version number.
export function normaliseTag(tag, evaluatedRevision) {
  const version = tag.match(
    /(?:^|[@v/-])(\d+(?:\.\d+)+(?:[-+][0-9A-Za-z.-]+)?)$/,
  )?.[1];
  if (!version) return null;
  return evaluatedRevision?.startsWith("v") ? `v${version}` : version;
}

export const sqlString = (s) => `'${s.replaceAll("'", "''")}'`;

// "https://github.com/o/r/tree/main/x/y" -> { repo: "o/r", branch: "main", path: "x/y" }; null if not GitHub.
// shortcut: the branch is one segment, so a branch with a slash is read wrongly; none is used today.
export function githubRepo(url) {
  const m = (url ?? "").match(
    /^https:\/\/github\.com\/([^/]+)\/([^/#?]+)(?:\/tree\/([^/#?]+)\/([^#?]+?)\/?)?(?:[#?].*)?$/,
  );
  if (!m) return null;
  return {
    repo: `${m[1]}/${m[2].replace(/\.git$/, "")}`,
    branch: m[3] ?? null,
    path: m[4] ?? null,
  };
}

const parts = (v) =>
  v.replace(/^v/, "").split(/[-+]/)[0].split(".").map(Number);

// True when both are version numbers and the latest is lower than the evaluated: another series.
export function isLower(latest, evaluated) {
  if (!/^v?\d+(\.\d+)*/.test(evaluated ?? "") || isCommitSha(evaluated))
    return false;
  const [a, b] = [parts(latest), parts(evaluated)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d < 0;
  }
  return false;
}

const gh = (path, jq) => {
  try {
    return execFileSync("gh", ["api", path, "--jq", jq], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
};

function findLatest({ repo, branch, path }, revision) {
  if (isCommitSha(revision)) {
    const sha = path
      ? gh(
          `repos/${repo}/commits?sha=${encodeURIComponent(branch)}&path=${encodeURIComponent(path)}&per_page=1`,
          ".[0].sha",
        )
      : gh(`repos/${repo}/commits/HEAD`, ".sha");
    return sha ? { latest: sha } : { why: "no commit found" };
  }
  // shortcut: the tags API is not sorted by date, so the fallback may miss the newest tag.
  const tag =
    gh(`repos/${repo}/releases/latest`, ".tag_name") ||
    gh(`repos/${repo}/tags`, ".[0].name");
  if (!tag) return { why: "no release or tag" };
  const latest = normaliseTag(tag, revision);
  if (!latest) return { why: `tag "${tag}" has no version number` };
  if (isLower(latest, revision))
    return {
      why: `no comparable: la evaluada (${revision}) es mayor que la última publicada (${latest})`,
    };
  return { latest };
}

function main() {
  const [owner, bodyPath, flag] = process.argv.slice(2);
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      owner ?? "",
    ) ||
    !bodyPath ||
    (flag && flag !== "--remote")
  ) {
    throw new Error(
      "usage: node research/tools/latest-versions.mjs <owner-uuid> <body.sql> [--remote]",
    );
  }
  const query = `select t.name, t.repo_url, (select e.revision from public.tool_evaluations e where e.tool_id = t.id and e.status = 'completed' order by e.evaluated_on desc nulls last limit 1) as revision from public.tools t where t.owner_id = '${owner}' order by t.name`;
  const out = execSync(
    `pnpm exec supabase db query -o json "${query}"${flag ? " --remote" : ""}`,
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 1 << 24,
    },
  );
  const rows = JSON.parse(
    out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1),
  ).rows;

  const today = new Date().toISOString().slice(0, 10);
  const statements = [];
  const summary = [];
  for (const { name, repo_url, revision } of rows) {
    const repo = githubRepo(repo_url);
    const found = repo
      ? findLatest(repo, revision)
      : { why: "no GitHub repo_url" };
    if (!found.latest) {
      summary.push({
        tool: name,
        evaluated: revision,
        latest: "-",
        nueva: `skipped: ${found.why}`,
      });
      continue;
    }
    summary.push({
      tool: name,
      evaluated: revision,
      latest: found.latest,
      nueva: found.latest !== revision ? "yes" : "no",
    });
    statements.push(
      `update public.tools set latest_version = ${sqlString(found.latest)}, latest_checked_on = '${today}' where name = ${sqlString(name)};`,
      `get diagnostics n = row_count; if n <> 1 then raise exception 'tool ${name.replaceAll("'", "''")}: % rows', n; end if;`,
    );
  }
  writeFileSync(
    bodyPath,
    [
      `-- Latest known version of each tool (D8), looked up on ${today} by research/tools/latest-versions.mjs.`,
      "-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.",
      ...statements,
      "",
    ].join("\n"),
    "utf8",
  );
  console.table(summary);
  console.log(`${statements.length / 2} updates -> ${bodyPath}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
