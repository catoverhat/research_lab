// What the comparator reads. Writes are in actions.ts: a Server Action is a public endpoint.
import { byProduct } from "@/shared/format";
import { type Client, must } from "@/shared/supabase/server";

export type ComparisonDetails = NonNullable<
  NonNullable<Awaited<ReturnType<typeof loadComparison>>>["details"]
>;

/**
 * A project's experiments and, for the chosen ones (in the order given; ids from another project are
 * ignored), their sensory stats, recipe lines (by product) and nutrition. Null when the project does
 * not exist. With fewer than two chosen runs there is nothing to compare, so nothing more is read.
 */
export async function loadComparison(
  supabase: Client,
  projectId: string,
  selected: string[],
) {
  const [project, runsRes] = await Promise.all([
    supabase
      .from("research_projects")
      .select("id, key")
      .eq("id", projectId)
      .maybeSingle(),
    supabase
      .from("v_experiment_summary")
      .select("*")
      .eq("project_id", projectId)
      .order("performed_on", { ascending: false, nullsFirst: true })
      .order("experiment_id"),
  ]);
  const p = must(project);
  if (!p) return null;
  const runs = must(runsRes);
  const chosen = selected.flatMap((id) =>
    runs.filter((r) => r.experiment_id === id),
  );
  const base = { projectKey: p.key, runs, chosen };
  if (chosen.length < 2) return { ...base, details: null };

  const ids = chosen.map((r) => r.experiment_id);
  const formulationIds = [...new Set(chosen.map((r) => r.formulation_id))];
  const [sensory, lines, nutrition] = await Promise.all([
    supabase.from("v_experiment_sensory").select("*").in("experiment_id", ids),
    supabase
      .from("formulation_ingredients")
      .select(
        "formulation_id, product_id, quantity, products(brand, name, package_size, unit)",
      )
      .in("formulation_id", formulationIds),
    supabase
      .from("v_formulation_nutrition")
      .select("*")
      .in("formulation_id", formulationIds),
  ]);
  return {
    ...base,
    details: {
      sensory: must(sensory),
      lines: must(lines).sort(byProduct),
      nutrition: must(nutrition),
    },
  };
}
