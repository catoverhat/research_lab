import { Constants } from "../../shared/database/database.types.ts";

/** Checks grouped by criterion, in the enum's order; a criterion without checks keeps its empty group. */
export function groupByCriterion<T extends { criterion: string }>(checks: T[]) {
  return Constants.public.Enums.tool_criterion.map((c) => ({ criterion: c, checks: checks.filter((k) => k.criterion === c) }));
}

/** A 40-hex commit shows as its first 7 characters; a version or anything else as it came. */
export const shortRevision = (value: string | null) => (value && /^[0-9a-f]{40}$/i.test(value) ? value.slice(0, 7) : value);

/** "9 comprobaciones · 3 a favor · 6 en contra", plus "· 1 bloquea" / "· 2 sin determinar" only when there are some. */
export function checksSummary(s: { checks: number | null; favorable: number | null; unfavorable: number | null; blocking: number | null; undetermined: number | null }) {
  return [
    `${s.checks ?? 0} ${s.checks === 1 ? "comprobación" : "comprobaciones"}`,
    `${s.favorable ?? 0} a favor`,
    `${s.unfavorable ?? 0} en contra`,
    ...(s.blocking ? [`${s.blocking} ${s.blocking === 1 ? "bloquea" : "bloquean"}`] : []),
    ...(s.undetermined ? [`${s.undetermined} sin determinar`] : []),
  ].join(" · ");
}
