import { must, type Client } from "@/shared/supabase/server";

/** The project's hypotheses and conclusions; each hypothesis says whether a recorded experiment froze it and whether any experiment blocks deleting it. */
export async function loadEvidence(supabase: Client, projectId: string) {
  const [hypotheses, findings] = await Promise.all([
    supabase
      .from("hypotheses")
      .select("id, statement, rationale, status, experiments(status)")
      .eq("project_id", projectId)
      .order("created_at")
      .order("id"),
    supabase
      .from("findings")
      .select(
        "id, statement, evidence_level, experiment_id, tool_evaluation_id, tool_evaluations(revision, evaluated_on, tools(name)), hypotheses(statement), experiments(formulations(code, version))",
      )
      .eq("project_id", projectId)
      .order("created_at")
      .order("id"),
  ]);
  return {
    hypotheses: must(hypotheses).map(({ experiments, ...h }) => ({
      ...h,
      frozen: experiments.some((e) =>
        ["completed", "failed"].includes(e.status),
      ),
      hasExperiments: experiments.length > 0,
    })),
    findings: must(findings),
  };
}
