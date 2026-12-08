// What the project list reads. Writes are in actions.ts: a Server Action is a public endpoint.
import { must, type Client } from "@/shared/supabase/server";
import type { z } from "zod";
import type { projectFilters } from "./schema";

type Filters = Omit<z.infer<typeof projectFilters>, "q"> & {
  /** The ilike pattern from `searchPattern`, or null for no search. */
  pattern: string | null;
};

/**
 * The projects that match the filters, how many there are in all, and how many projects
 * each area has (an area in use cannot be deleted).
 */
export async function loadProjects(
  supabase: Client,
  { pattern, tipo, estado, area }: Filters,
) {
  let query = supabase
    .from("v_project_list")
    .select("id, key, title, status, module, objective, area_name")
    .order("area_name", { ascending: true, nullsFirst: false })
    .order("module")
    .order("key_number");
  if (pattern) query = query.ilike("search_text", pattern);
  if (tipo) query = query.eq("module", tipo);
  if (estado) query = query.eq("status", estado);
  if (area)
    query =
      area === "none" ? query.is("area_id", null) : query.eq("area_id", area);

  const [projects, total, areaUse] = await Promise.all([
    query.then(must),
    supabase
      .from("v_project_list")
      .select("id", { count: "exact", head: true })
      .then((r) => {
        must(r);
        return r.count ?? 0;
      }),
    supabase
      .from("research_projects")
      .select("area_id")
      .not("area_id", "is", null)
      .then(must),
  ]);
  const inUse = new Map<string, number>();
  for (const p of areaUse)
    if (p.area_id) inUse.set(p.area_id, (inUse.get(p.area_id) ?? 0) + 1);
  return { projects, total, inUse };
}

/** The key and title for the tab name; null when the project does not exist. */
export async function loadProjectTitle(supabase: Client, projectId: string) {
  return must(
    await supabase
      .from("research_projects")
      .select("key, title")
      .eq("id", projectId)
      .maybeSingle(),
  );
}

// What a project holds; with any of it the database refuses to delete the project.
const contents = [
  "formulations",
  "hypotheses",
  "findings",
  "research_reports",
  "sources",
  "attachments",
  "tool_evaluations",
  "knowledge_questions",
] as const;

/** One project and whether it is empty (the only kind that can be deleted); null when it does not exist. */
export async function loadProject(supabase: Client, projectId: string) {
  const [project, ...counts] = await Promise.all([
    supabase
      .from("research_projects")
      .select("*")
      .eq("id", projectId)
      .maybeSingle()
      .then(must),
    ...contents.map((table) =>
      supabase
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .then((r) => {
          must(r);
          return r.count ?? 0;
        }),
    ),
  ]);
  if (!project) return null;
  return { project, empty: counts.every((n) => n === 0) };
}
