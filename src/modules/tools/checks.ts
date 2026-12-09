import { Constants } from "@/shared/database/database.types";

/** Checks grouped by criterion, in the enum's order; a criterion without checks keeps its empty group. */
export function groupByCriterion<T extends { criterion: string }>(checks: T[]) {
  return Constants.public.Enums.tool_criterion.map((c) => ({
    criterion: c,
    checks: checks.filter((k) => k.criterion === c),
  }));
}

/** Criteria whose every check is «Sin determinar»: checked on paper, still unknown in fact. */
export const undeterminedOnly = (
  checks: { criterion: string; result: string | null }[],
) =>
  groupByCriterion(checks).filter(
    (g) => g.checks.length > 0 && g.checks.every((c) => c.result === null),
  ).length;

type Counts = {
  favorable: number | null;
  unfavorable: number | null;
  blocking: number | null;
  undetermined: number | null;
};

// "3 a favor · 6 en contra", plus "1 bloquea" / "2 sin determinar" only when there are some
// (`always`: also the zero counts of favorable and unfavorable).
function breakdown(c: Counts, always: boolean) {
  const parts: [number | null, string, boolean][] = [
    [c.favorable, "a favor", always],
    [c.unfavorable, "en contra", always],
    [c.blocking, c.blocking === 1 ? "bloquea" : "bloquean", false],
    [c.undetermined, "sin determinar", false],
  ];
  return parts
    .filter(([n, , force]) => n || force)
    .map(([n, text]) => `${n ?? 0} ${text}`);
}

/** "3 a favor · 6 en contra · 1 bloquea" (the figure under the total). */
export const checksBreakdown = (s: Counts) => breakdown(s, true).join(" · ");

/** "9 · 3 a favor · 6 en contra" (the table's column is already titled «Comprobaciones»). */
export const checksSummary = (s: Counts & { checks: number | null }) =>
  checksParts(s).join(" · ");

/** The parts of `checksSummary`, so the table can keep each one on a single line. */
export const checksParts = (s: Counts & { checks: number | null }) => [
  `${s.checks ?? 0}`,
  ...breakdown(s, true),
];

/** One criterion's line: "2 comprobaciones · 1 a favor · 1 en contra", or "Sin comprobar" when nothing was checked. */
export function criterionSummary(checks: { result: string | null }[]) {
  if (checks.length === 0) return "Sin comprobar";
  const count = (result: string | null) =>
    checks.filter((c) => c.result === result).length;
  const counts = {
    favorable: count("favorable"),
    unfavorable: count("unfavorable"),
    blocking: count("blocking"),
    undetermined: count(null),
  };
  return [
    `${checks.length} ${checks.length === 1 ? "comprobación" : "comprobaciones"}`,
    ...breakdown(counts, false),
  ].join(" · ");
}
