type Evaluation = {
  tool_id: string | null;
  status: string | null;
  evaluated_on: string | null;
};

// The current evaluation is the most recent completed one; with none, a planned one, and then a cancelled one.
const rank: Record<string, number> = { completed: 0, planned: 1, cancelled: 2 };
const newerFirst = (a: Evaluation, b: Evaluation) =>
  (b.evaluated_on ?? "").localeCompare(a.evaluated_on ?? "");

/**
 * One entry per tool: its current evaluation and the others, most recent first. Tools whose current
 * evaluation is completed come first, the most recent first; the rest go last, as they came.
 */
export function byTool<T extends Evaluation>(evaluations: T[]) {
  const groups = new Map<string | null, T[]>();
  for (const e of evaluations) {
    groups.set(e.tool_id, [...(groups.get(e.tool_id) ?? []), e]);
  }
  return [...groups.values()]
    .flatMap((list) => {
      const [current, ...others] = list.toSorted(
        (a, b) =>
          (rank[a.status ?? ""] ?? 3) - (rank[b.status ?? ""] ?? 3) ||
          newerFirst(a, b),
      );
      // A group always has one: the guard is for the type, not a real case.
      return current ? [{ current, others: others.toSorted(newerFirst) }] : [];
    })
    .toSorted(
      (a, b) =>
        Number(a.current.status !== "completed") -
          Number(b.current.status !== "completed") ||
        newerFirst(a.current, b.current),
    );
}
