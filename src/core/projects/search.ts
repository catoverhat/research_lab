/**
 * The ilike pattern for the project search: lowercase and without accents (like v_project_list.search_text),
 * with `%`, `_` and `\` escaped so they are searched literally. Blank means no search (null).
 */
export function searchPattern(q: string): string | null {
  const plain = q.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  // `*` is also a wildcard in PostgREST's ilike and cannot be escaped: it becomes `_` (any one character).
  return plain
    ? `%${plain.replace(/[\\%_]/g, "\\$&").replace(/\*/g, "_")}%`
    : null;
}
