import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import { date, label, num } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { ArrivalHeading } from "@/shared/ui/arrival-heading";
import { ActionForm, SubmitButton } from "@/shared/ui/form";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { CostCell } from "@/modules/food/formulations/formulations-section";
import { createExperiment } from "./actions";
import { ExperimentFields } from "./experiment-fields";
import { experimentStatus, isRecorded } from "./schema";

export async function ExperimentsSection({
  supabase,
  projectId,
}: {
  supabase: Client;
  projectId: string;
}) {
  const [experiments, formulations, hypotheses] = await Promise.all([
    supabase
      .from("v_experiment_summary")
      .select(
        "experiment_id, code, version, status, performed_on, total_cost, ingredients_without_price, overall_score",
      )
      .eq("project_id", projectId)
      .order("performed_on", { ascending: false, nullsFirst: true })
      .order("experiment_id"),
    supabase
      .from("formulations")
      .select("id, code, version, name")
      .eq("project_id", projectId)
      .order("code")
      .order("version"),
    supabase
      .from("hypotheses")
      .select("id, statement")
      .eq("project_id", projectId)
      .order("created_at")
      .order("id"),
  ]);
  const runs = must(experiments);
  const recipes = must(formulations);

  return (
    <section id="experimentos" className="card scroll-mt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <ArrivalHeading anchor="experimentos">Experimentos</ArrivalHeading>
        {runs.length >= 2 && (
          <Link href={`/projects/${projectId}/compare`}>
            Comparar experimentos
          </Link>
        )}
      </div>
      {runs.length === 0 ? (
        <p className="muted">
          {recipes.length === 0
            ? "Aún no hay experimentos."
            : "Aún no hay experimentos. Crea el primero con «Nuevo experimento»."}
        </p>
      ) : (
        <Table
          head={
            <>
              <th>Fecha</th>
              <th>Receta</th>
              <th>Estado</th>
              <th>Coste del lote (precios de su fecha)</th>
              <th>Nota global (1 a 9)</th>
            </>
          }
        >
          {runs.map((e) => (
            <Row key={e.experiment_id}>
              <RowTitle className="sm:whitespace-nowrap">
                <Link
                  href={`/projects/${projectId}/experiments/${e.experiment_id}`}
                >
                  {date(e.performed_on, "Sin fecha")}
                </Link>
              </RowTitle>
              <Cell label="Receta">
                {e.code} v{e.version}
              </Cell>
              <Cell label="Estado">
                <Badge status={e.status}>
                  {label(experimentStatus, e.status)}
                </Badge>
              </Cell>
              <Cell label="Coste del lote">
                <CostCell
                  value={e.total_cost}
                  missing={e.ingredients_without_price}
                />
              </Cell>
              <Cell label="Nota global (1 a 9)">
                {e.overall_score == null && isRecorded(e.status)
                  ? "Sin evaluar"
                  : num(e.overall_score, 1)}
              </Cell>
            </Row>
          ))}
        </Table>
      )}
      {recipes.length === 0 ? (
        <p className="muted">
          Crea antes una receta. <a href="#recetas">Ir a Recetas</a>
        </p>
      ) : (
        <details>
          <summary>Nuevo experimento</summary>
          <ActionForm
            action={createExperiment.bind(null, projectId)}
            warnUnsaved
            className="form-grid pt-3"
          >
            <ExperimentFields
              projectId={projectId}
              formulations={recipes}
              hypotheses={must(hypotheses)}
            />
            <div>
              <SubmitButton>Crear experimento</SubmitButton>
            </div>
          </ActionForm>
        </details>
      )}
    </section>
  );
}
