import Link from "next/link";
import { badgeClass } from "@/shared/ui/badge";
import { date, label, num } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { ActionForm, SubmitButton } from "@/shared/ui/form";
import { CostCell } from "../formulations/formulations-section";
import { createExperiment } from "./actions";
import { ExperimentFields } from "./experiment-fields";
import { experimentStatus } from "./schema";

export async function ExperimentsSection({ supabase, projectId }: { supabase: Client; projectId: string }) {
  const [experiments, formulations, hypotheses] = await Promise.all([
    supabase
      .from("v_experiment_summary")
      .select("experiment_id, code, version, status, performed_on, total_cost, ingredients_without_price, overall_score")
      .eq("project_id", projectId)
      .order("performed_on", { ascending: false, nullsFirst: true })
      .order("experiment_id"),
    supabase
      .from("formulations")
      .select("id, code, version, name")
      .eq("project_id", projectId)
      .order("code")
      .order("version"),
    supabase.from("hypotheses").select("id, statement").eq("project_id", projectId).order("created_at").order("id"),
  ]);
  const runs = must(experiments);

  return (
    <section id="experimentos" className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>Experimentos</h2>
        {runs.length >= 2 && <Link href={`/projects/${projectId}/compare`}>Comparar experimentos</Link>}
      </div>
      {runs.length === 0 ? (
        <p className="muted">Aún no hay experimentos.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Receta</th>
                <th>Estado</th>
                <th>Coste del lote (precios de su fecha)</th>
                <th>Nota global</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((e) => (
                <tr key={e.experiment_id}>
                  <td className="sm:whitespace-nowrap">
                    <Link href={`/projects/${projectId}/experiments/${e.experiment_id}`}>
                      {date(e.performed_on, "Sin fecha")}
                    </Link>
                  </td>
                  <td data-label="Receta">
                    {e.code} v{e.version}
                  </td>
                  <td data-label="Estado">
                    <span className={badgeClass(e.status)}>{label(experimentStatus, e.status)}</span>
                  </td>
                  <td data-label="Coste del lote">
                    <CostCell value={e.total_cost} missing={e.ingredients_without_price} />
                  </td>
                  <td data-label="Nota global">{num(e.overall_score, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <details>
        <summary>Nuevo experimento</summary>
        <ActionForm action={createExperiment.bind(null, projectId)} className="form-grid pt-3">
          <ExperimentFields formulations={must(formulations)} hypotheses={must(hypotheses)} />
          <div>
            <SubmitButton>Crear experimento</SubmitButton>
          </div>
        </ActionForm>
      </details>
    </section>
  );
}
