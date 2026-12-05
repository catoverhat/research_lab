import { cx } from "class-variance-authority";
import Link from "next/link";
import { Fragment } from "react";
import { Constants } from "@/shared/database/database.types";
import { date, label } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { badgeClass } from "@/shared/ui/badge";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { checksParts, shortRevision } from "./checks";
import { evaluationStatus, recommendation } from "./schema";

const criteriaCount = Constants.public.Enums.tool_criterion.length;

export async function EvaluationsSection({
  supabase,
  projectId,
}: {
  supabase: Client;
  projectId: string;
}) {
  const evaluations = must(
    await supabase
      .from("v_tool_evaluation_summary")
      .select("*")
      .eq("project_id", projectId)
      .order("evaluated_on", { ascending: false, nullsFirst: false })
      .order("tool_name"),
  ).toSorted(
    (a, b) => Number(a.status === "planned") - Number(b.status === "planned"),
  ); // planned last (the sort is stable)

  return (
    <section id="evaluaciones" className="card scroll-mt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>Evaluaciones</h2>
        <span className="muted">
          De la más reciente a la más antigua; planificadas al final.
        </span>
      </div>
      {evaluations.length === 0 ? (
        <p className="muted">Aún no hay evaluaciones.</p>
      ) : (
        <Table
          head={
            <>
              <th>Herramienta</th>
              <th>Ámbito</th>
              <th>Estado</th>
              <th>Recomendación</th>
              <th>Decisión</th>
              <th>Comprobaciones</th>
              <th>Cobertura</th>
            </>
          }
        >
          {evaluations.map((e) => (
            <Row key={e.evaluation_id}>
              <RowTitle className="sm:whitespace-nowrap">
                <Link
                  href={`/projects/${projectId}/evaluations/${e.evaluation_id}`}
                >
                  {e.tool_name}
                </Link>
                {(e.revision || e.evaluated_on) && (
                  <span className="block font-mono text-xs font-normal text-on-surface-variant">
                    {e.revision && (
                      <span title={e.revision}>
                        <span className="sr-only">Revisión </span>
                        {shortRevision(e.revision)}
                      </span>
                    )}
                    {e.revision && e.evaluated_on && " · "}
                    {e.evaluated_on && (
                      <span className="tabular-nums">
                        <span className="sr-only">fecha </span>
                        {date(e.evaluated_on)}
                      </span>
                    )}
                  </span>
                )}
              </RowTitle>
              <Cell label="Ámbito">{e.workspace_name ?? "Global"}</Cell>
              <Cell label="Estado">
                <span className={badgeClass(e.status)}>
                  {label(evaluationStatus, e.status)}
                </span>
              </Cell>
              <Cell label="Recomendación">
                {e.recommendation ? (
                  <span className={badgeClass(e.recommendation)}>
                    {label(recommendation, e.recommendation)}
                  </span>
                ) : (
                  "—"
                )}
              </Cell>
              <Cell label="Decisión">
                {e.decision ? (
                  <span className={badgeClass(e.decision)}>
                    {label(recommendation, e.decision)}
                  </span>
                ) : e.status === "completed" ? (
                  "Sin decidir"
                ) : (
                  "—"
                )}
              </Cell>
              <Cell label="Comprobaciones" className="text-sm">
                {e.status === "planned" ? (
                  "—"
                ) : (
                  // One wrapper: a flex Cell would make each part a non-wrapping flex item on phones
                  <span>
                    {checksParts(e).map((part, i) => (
                      <Fragment key={part}>
                        {i > 0 && " · "}
                        <span className="whitespace-nowrap">{part}</span>
                      </Fragment>
                    ))}
                  </span>
                )}
              </Cell>
              <Cell
                label="Cobertura"
                className={cx(
                  "sm:whitespace-nowrap text-sm tabular-nums",
                  e.criteria_without_check && "text-warning",
                )}
              >
                {e.criteria_without_check == null
                  ? "—"
                  : `${criteriaCount - e.criteria_without_check} de ${criteriaCount}`}
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </section>
  );
}
