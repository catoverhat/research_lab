import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import { label, missing as missingText, money, text } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { ArrivalHeading } from "@/shared/ui/arrival-heading";
import { ActionForm, SubmitButton } from "@/shared/ui/form";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { createFormulation } from "./actions";
import { FormulationFields } from "./formulation-fields";
import { formulationStatus } from "./schema";

/** A cost; a partial sum is labelled, never shown as complete. */
export function CostCell({
  value,
  missing,
  batch,
}: {
  value: number | null;
  missing: number | null;
  batch?: boolean;
}) {
  return (
    <>
      {money(value)}
      {batch && value != null && " por lote"}
      {!!missing && (
        <span className="warning"> · {missingText(missing, "precio")}</span>
      )}
    </>
  );
}

export async function FormulationsSection({
  supabase,
  projectId,
}: {
  supabase: Client;
  projectId: string;
}) {
  const [formulations, costs] = await Promise.all([
    supabase
      .from("formulations")
      .select("id, code, version, name, status")
      .eq("project_id", projectId)
      .order("code")
      .order("version"),
    supabase
      .from("v_formulation_cost")
      .select(
        "formulation_id, cost_per_serving, total_cost, ingredients_without_price",
      )
      .eq("project_id", projectId),
  ]);
  const recipes = must(formulations);
  const costById = new Map(must(costs).map((c) => [c.formulation_id, c]));

  return (
    <section id="recetas" className="card scroll-mt-4">
      <ArrivalHeading anchor="recetas">Recetas</ArrivalHeading>
      {recipes.length === 0 ? (
        <p className="muted">
          Aún no hay recetas. Crea la primera con «Nueva receta».
        </p>
      ) : (
        <Table
          head={
            <>
              <th>Receta</th>
              <th>Nombre</th>
              <th>Estado</th>
              <th>Coste por ración (precios actuales)</th>
            </>
          }
        >
          {recipes.map((f) => {
            const cost = costById.get(f.id);
            return (
              <Row key={f.id}>
                <RowTitle>
                  <Link href={`/projects/${projectId}/formulations/${f.id}`}>
                    {f.code} v{f.version}
                  </Link>
                </RowTitle>
                <Cell label="Nombre">{text(f.name)}</Cell>
                <Cell label="Estado">
                  <Badge status={f.status}>
                    {label(formulationStatus, f.status)}
                  </Badge>
                </Cell>
                <Cell label="Coste por ración">
                  <CostCell
                    value={cost?.cost_per_serving ?? cost?.total_cost ?? null}
                    batch={cost?.cost_per_serving == null}
                    missing={cost?.ingredients_without_price ?? null}
                  />
                </Cell>
              </Row>
            );
          })}
        </Table>
      )}
      <details>
        <summary>Nueva receta</summary>
        <ActionForm
          action={createFormulation.bind(null, projectId)}
          warnUnsaved
          className="form-grid pt-3"
        >
          <FormulationFields />
          <div>
            <SubmitButton>Crear receta</SubmitButton>
          </div>
        </ActionForm>
      </details>
    </section>
  );
}
