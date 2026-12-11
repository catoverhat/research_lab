import { must, type Client } from "@/shared/supabase/server";
import { byTool } from "./current";

/** The tools of a project for its catalog: one row each, with its current evaluation, the others, where it is in use and its latest known version. */
export async function loadToolCatalog(supabase: Client, projectId: string) {
  const [evaluations, adoptions, tools] = await Promise.all([
    supabase
      .from("v_tool_evaluation_summary")
      .select("*")
      .eq("project_id", projectId)
      .order("evaluated_on", { ascending: false, nullsFirst: false })
      .order("tool_name"),
    supabase
      .from("v_tool_inventory")
      .select("tool_id, workspace_name, version")
      .order("workspace_name", { nullsFirst: true }),
    supabase.from("tools").select("id, latest_version"),
  ]);
  const evaluationRows = must(evaluations);
  const adoptionRows = must(adoptions);
  const latestVersions = new Map(
    must(tools).map((t) => [t.id, t.latest_version]),
  );
  return {
    evaluations: evaluationRows.length,
    tools: byTool(evaluationRows).map(({ current, others }) => ({
      current,
      others,
      adoptions: adoptionRows.filter((a) => a.tool_id === current.tool_id),
      latest: latestVersions.get(current.tool_id) ?? null,
    })),
  };
}
