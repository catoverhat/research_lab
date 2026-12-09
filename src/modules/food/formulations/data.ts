// What the recipe page reads. Writes are in actions.ts: a Server Action is a public endpoint.
import { byProduct } from "@/shared/format";
import { type Client, must } from "@/shared/supabase/server";

/** The recipe's code, version and name, for the tab title; null when it is not in that project. */
export async function loadFormulationTitle(
  supabase: Client,
  projectId: string,
  formulationId: string,
) {
  return must(
    await supabase
      .from("formulations")
      .select("code, version, name")
      .eq("id", formulationId)
      .eq("project_id", projectId)
      .maybeSingle(),
  );
}

/**
 * One recipe with its project key, ingredients (by product), cost, nutrition, experiments, sibling
 * versions and the products to add; null when the recipe or its project does not exist.
 */
export async function loadFormulation(
  supabase: Client,
  projectId: string,
  formulationId: string,
) {
  const f = must(
    await supabase
      .from("formulations")
      .select("*")
      .eq("id", formulationId)
      .eq("project_id", projectId)
      .maybeSingle(),
  );
  if (!f) return null;

  const [
    projectRes,
    ingredients,
    cost,
    nutrition,
    experiments,
    versions,
    products,
  ] = await Promise.all([
    supabase
      .from("research_projects")
      .select("key")
      .eq("id", projectId)
      .maybeSingle(),
    supabase
      .from("formulation_ingredients")
      .select("id, quantity, notes, products(brand, name, package_size, unit)")
      .eq("formulation_id", f.id),
    supabase
      .from("v_formulation_cost")
      .select("*")
      .eq("formulation_id", f.id)
      .maybeSingle(),
    supabase
      .from("v_formulation_nutrition")
      .select("*")
      .eq("formulation_id", f.id)
      .maybeSingle(),
    supabase
      .from("experiments")
      .select("id, status, performed_on")
      .eq("formulation_id", f.id)
      .order("performed_on"),
    supabase
      .from("formulations")
      .select("id, version")
      .eq("project_id", projectId)
      .eq("code", f.code)
      .order("version"),
    supabase
      .from("products")
      .select("id, brand, name, package_size, unit")
      .order("brand")
      .order("name"),
  ]);
  const project = must(projectRes);
  if (!project) return null;
  return {
    formulation: f,
    projectKey: project.key,
    ingredients: must(ingredients).sort(byProduct),
    cost: must(cost),
    nutrition: must(nutrition),
    runs: must(experiments),
    versions: must(versions),
    products: must(products),
  };
}
