// PostToolUse hook (.claude/settings.json): after Claude writes or edits a file, Biome formats it (the
// same style the editor saves) and lints it, so a broken rule is fixed right away instead of in review
// or in the e2e. The diagnostics go back to Claude as exit 2 with stderr. A file Biome does not handle,
// or a missing Biome, passes silently.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { extname, isAbsolute, join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const LINTED = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".jsonc",
  ".css",
  ".yml",
  ".yaml",
]);

/** The file to lint, relative to the project, or null when it is outside it or not a type Biome lints. */
export function lintTarget(filePath, projectDir) {
  if (!filePath || !projectDir || !LINTED.has(extname(filePath).toLowerCase()))
    return null;
  const rel = relative(projectDir, filePath);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) return null;
  return rel;
}

/** Runs a Biome command on one file; returns its output when it fails, or null. */
function biome(command, file, projectDir) {
  const bin = join(
    projectDir,
    "node_modules",
    "@biomejs",
    "biome",
    "bin",
    "biome",
  );
  if (!existsSync(bin)) return null;
  const args = [
    bin,
    ...command,
    "--no-errors-on-unmatched",
    "--colors=off",
    file,
  ];
  const r = spawnSync(process.execPath, args, {
    cwd: projectDir,
    encoding: "utf8",
  });
  return r.status === 0 ? null : `${r.stdout}${r.stderr}`.trim();
}

/** Formats the file in place, as the editor does on save (biome.jsonc: 80 columns). */
export const format = (file, projectDir) =>
  biome(["format", "--write"], file, projectDir);

/** Lints one file; returns its diagnostics, or null when the file is clean. */
export const lint = (file, projectDir) =>
  biome(
    ["lint", "--error-on-warnings", "--max-diagnostics=30"],
    file,
    projectDir,
  );

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const file = lintTarget(
    input.tool_input?.file_path ?? input.tool_response?.filePath,
    projectDir,
  );
  if (!file) return;
  // Agents write the same style the editor saves; a file that does not parse is left to lint.
  format(file, projectDir);
  const diagnostics = lint(file, projectDir);
  if (diagnostics) {
    process.stderr.write(
      `Biome encontró problemas en ${file}. Corrígelos; si es una excepción justificada, usa biome-ignore con el motivo.\n${diagnostics}`,
    );
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
