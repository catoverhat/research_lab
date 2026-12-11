import { plain } from "@/shared/text";

/**
 * The ilike pattern for the project search: lowercase and without accents (like v_project_list.search_text),
 * with `%`, `_` and `\` escaped so they are searched literally. Blank means no search (null).
 */
export function searchPattern(q: string): string | null {
  const needle = plain(q).trim();
  // `*` is also a wildcard in PostgREST's ilike and cannot be escaped: it becomes `_` (any one character).
  return needle
    ? `%${needle.replace(/[\\%_]/g, "\\$&").replace(/\*/g, "_")}%`
    : null;
}
