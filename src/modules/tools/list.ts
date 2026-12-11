// The tool catalog: search, filters and order, applied to the rows the page has loaded.
import { z } from "zod";
import { oneOf } from "@/shared/forms";
import { plain } from "@/shared/text";

/** Orders of the list; the first is the default. */
export const toolOrder = {
  favorables: "Más comprobaciones a favor",
  reciente: "Más reciente",
  nombre: "Nombre (A–Z)",
};

/** What waits for a decision, and what is in use; the keys are the ones in the URL. */
export const toolFilter = {
  "sin-decidir": "Sin decidir",
  planificadas: "Planificadas",
  "en-uso-rechazada": "En uso pero rechazada",
  "en-uso": "En uso",
};
type ToolFilter = keyof typeof toolFilter;

/** The list options in the URL. An unknown value is ignored, as if there were none. */
export const toolFilters = z.object({
  q: z.string().max(200).catch(""),
  filtro: oneOf(toolFilter).optional().catch(undefined),
  orden: oneOf(toolOrder).catch("favorables"),
});

type ListRow = {
  current: {
    tool_name: string;
    status: string | null;
    decision: string | null;
    recommendation: string | null;
    favorable: number | null;
    evaluated_on: string | null;
  };
  adoptions: unknown[];
};

const collator = new Intl.Collator("es", { numeric: true });
const byName = (a: ListRow, b: ListRow) =>
  collator.compare(a.current.tool_name, b.current.tool_name);
const newestFirst = (a: ListRow, b: ListRow) =>
  (b.current.evaluated_on ?? "").localeCompare(a.current.evaluated_on ?? "");
// An evaluation that was not carried out has no checks to count: it goes last, not as a zero.
const favorable = (r: ListRow) =>
  r.current.status === "completed" ? (r.current.favorable ?? 0) : -1;

const orders = {
  favorables: (a: ListRow, b: ListRow) =>
    favorable(b) - favorable(a) || newestFirst(a, b) || byName(a, b),
  reciente: (a: ListRow, b: ListRow) =>
    Number(a.current.evaluated_on == null) -
      Number(b.current.evaluated_on == null) ||
    newestFirst(a, b) ||
    byName(a, b),
  nombre: byName,
};

/** A newer version than the evaluated one exists: it is time to evaluate again. */
export const newVersion = (
  latest: string | null,
  evaluated: string | null,
): boolean => Boolean(latest && evaluated && latest !== evaluated);

export function listTools<T extends ListRow>(
  rows: T[],
  { q, filtro, orden }: z.infer<typeof toolFilters>,
) {
  const needle = plain(q.trim());
  const found = needle
    ? rows.filter((r) => plain(r.current.tool_name).includes(needle))
    : rows;
  const inUse = (r: ListRow) => r.adoptions.length > 0;
  const matches: Record<ToolFilter, (r: ListRow) => boolean> = {
    "sin-decidir": (r) =>
      r.current.status === "completed" && r.current.decision == null,
    planificadas: (r) => r.current.status === "planned",
    // The user's decision counts; while there is none, the agent's recommendation (D9).
    "en-uso-rechazada": (r) =>
      inUse(r) && (r.current.decision ?? r.current.recommendation) === "reject",
    "en-uso": inUse,
  };
  return {
    /** Rows that match the search, before the filter. */
    found: found.length,
    counts: Object.fromEntries(
      Object.entries(matches).map(([f, match]) => [
        f,
        found.filter(match).length,
      ]),
    ) as Record<ToolFilter, number>,
    shown: (filtro ? found.filter(matches[filtro]) : [...found]).sort(
      orders[orden],
    ),
  };
}
