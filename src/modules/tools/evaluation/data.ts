import { must, type Client } from "@/shared/supabase/server";

/** Everything the evaluation page shows; null when it does not exist or belongs to another project. */
export async function loadEvaluation(
  supabase: Client,
  projectId: string,
  evaluationId: string,
) {
  // The previous and the next evaluation may be in another project: their links carry their own project.
  const neighbour =
    "id, project_id, revision, evaluated_on, recommendation, decision";
  const [
    evaluationRes,
    nextRes,
    summaryRes,
    checksRes,
    findingsRes,
    projectRes,
  ] = await Promise.all([
    supabase
      .from("tool_evaluations")
      .select(
        `*, tools(name, kind, repo_url, license, maintainer), workspaces(name), baseline:baseline_evaluation_id(${neighbour})` as const,
      )
      .eq("id", evaluationId)
      .eq("project_id", projectId)
      .maybeSingle()
      // Embedding by the FK column is many-to-one (one row or null); by table name a self-reference would return the inverse list.
      .overrideTypes<
        {
          baseline: {
            id: string;
            project_id: string;
            revision: string | null;
            evaluated_on: string | null;
            recommendation: string | null;
            decision: string | null;
          } | null;
        },
        { merge: true }
      >(),
    supabase
      .from("tool_evaluations")
      .select(neighbour)
      .eq("baseline_evaluation_id", evaluationId)
      .order("evaluated_on")
      .order("id"),
    supabase
      .from("v_tool_evaluation_summary")
      .select("*")
      .eq("evaluation_id", evaluationId)
      .maybeSingle(),
    supabase
      .from("tool_checks")
      .select("id, criterion, result, basis, statement, evidence, tools(name)")
      .eq("evaluation_id", evaluationId)
      .order("created_at")
      .order("id"),
    supabase
      .from("findings")
      .select("id, statement, evidence_level")
      .eq("tool_evaluation_id", evaluationId)
      .order("created_at")
      .order("id"),
    supabase
      .from("research_projects")
      .select("key")
      .eq("id", projectId)
      .maybeSingle(),
  ]);
  const evaluation = must(evaluationRes);
  const summary = must(summaryRes);
  const project = must(projectRes);
  if (!evaluation?.tools || !summary || !project) return null;

  return {
    projectKey: project.key,
    evaluation,
    next: must(nextRes),
    tool: evaluation.tools,
    summary,
    checks: must(checksRes),
    findings: must(findingsRes),
  };
}
