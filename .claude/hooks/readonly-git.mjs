// PreToolUse hook of the Explore subagent (.claude/agents/Explore.md): Bash may only run read-only
// git commands, so a cheap model can read the history but cannot change anything through Bash.
// Blocking is exit 2 with the reason on stderr (Claude Code shows it to the agent). It fails
// closed: unreadable input or anything unexpected is blocked too.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const READ_ONLY_GIT = /^git (log|show|blame|diff|status|grep|ls-files)(\s|$)/;
// Chaining, pipes, background, redirection, substitution and variables.
const SHELL_SYNTAX = /[;&|<>`$\r\n]/;
// Options that write a file or open another program.
const WRITES_OR_RUNS =
  /(^|\s)(--output(=|\s|$)|--ext-diff\b|--open-files-in-pager\b)/;
const GREP_PAGER = /^git grep\b.*(^|\s)-[^-\s]*O/;

/** Why the command is not allowed, or null when it is a plain read-only git command. */
export function blockReason(command) {
  const c = String(command ?? "").trim();
  if (!READ_ONLY_GIT.test(c))
    return "solo se permiten git log, show, blame, diff, status, grep y ls-files, sin nada delante.";
  if (SHELL_SYNTAX.test(c))
    return "sin encadenar, canalizar, redirigir ni sustituir (; & | < > ` $ ni saltos de línea).";
  if (WRITES_OR_RUNS.test(c) || GREP_PAGER.test(c))
    return "esa opción escribe un archivo o abre otro programa.";
  return null;
}

function main() {
  let reason;
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    reason =
      input.tool_name === "Bash"
        ? blockReason(input.tool_input?.command)
        : null;
  } catch {
    reason = "no se pudo leer la orden; se bloquea por seguridad.";
  }
  if (reason) {
    process.stderr.write(`Explore es de solo lectura: ${reason}`);
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
