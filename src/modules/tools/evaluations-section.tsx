import { Link } from "@/shared/ui/link";
import { Fragment } from "react";
import { Constants } from "@/shared/database/database.types";
import { date, label, shortRevision } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { Badge } from "@/shared/ui/badge";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { checksParts } from "./checks";
import { byTool } from "./current";
import { evaluationStatus, recommendation } from "./schema";

const criteriaCount = Constants.public.Enums.tool_criterion.length;

/** «3.1.0 · 20/11/2026», or what the evaluation has of the two. */
function RevisionAndDate({
  revision,
  evaluatedOn,
}: {
  revision: string | null;
  evaluatedOn: string | null;
}) {
  return (
    <>
      {/* A revision can be a long text: cut on a wide screen (the title and the evaluation keep it whole), wrapped on a phone. */}
      {revision && (
        <span
          title={revision}
          className="sm:inline-block sm:max-w-48 sm:truncate sm:align-bottom"
        >
          <span className="sr-only">Revisión </span>
          {shortRevision(revision)}
        </span>
      )}
      {revision && evaluatedOn && " · "}
      {evaluatedOn && (
        <span className="tabular-nums">
          <span className="sr-only">fecha </span>
          {date(evaluatedOn)}
        </span>
      )}
    </>
  );
}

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
  );
  const tools = byTool(evaluations);
  const href = (id: string | null) =>
    `/projects/${projectId}/evaluations/${id}` as const;

  return (
    <section id="evaluaciones" className="card scroll-mt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>Evaluaciones</h2>
        {tools.length > 0 && (
          <span className="muted">
            {tools.length} {tools.length === 1 ? "herramienta" : "herramientas"}{" "}
            · {evaluations.length}{" "}
            {evaluations.length === 1 ? "evaluación" : "evaluaciones"}. Cada
            fila es la evaluación vigente de una herramienta.
          </span>
        )}
      </div>
      {tools.length === 0 ? (
        <p className="muted">
          Aún no hay evaluaciones. Por ahora se registran fuera de la app, con
          los scripts de research/tools/.
        </p>
      ) : (
        <Table
          head={
            <>
              <th>Herramienta</th>
              <th>Ámbito</th>
              <th>Recomendación</th>
              <th>Decisión</th>
              <th>Comprobaciones</th>
              <th>Cobertura (criterios)</th>
            </>
          }
        >
          {tools.map(({ current: e, others }) => {
            // Nothing was checked in an evaluation that was not carried out: unknown, not zero.
            const unchecked = e.status !== "completed" && !e.checks;
            return (
              <Row key={e.evaluation_id}>
                <RowTitle className="sm:whitespace-nowrap">
                  <Link href={href(e.evaluation_id)}>{e.tool_name}</Link>
                  {e.status !== "completed" && (
                    <>
                      {" "}
                      <Badge status={e.status} className="align-middle">
                        {label(evaluationStatus, e.status)}
                      </Badge>
                    </>
                  )}
                  {(e.revision || e.evaluated_on) && (
                    <span className="block font-mono text-xs font-normal text-on-surface-variant">
                      <RevisionAndDate
                        revision={e.revision}
                        evaluatedOn={e.evaluated_on}
                      />
                    </span>
                  )}
                  {others.length > 0 && (
                    <details className="text-sm font-normal">
                      <summary>
                        {others.length}{" "}
                        {others.length === 1 ? "anterior" : "anteriores"}
                        <span className="sr-only"> de {e.tool_name}</span>
                      </summary>
                      <ul className="space-y-1 pt-1">
                        {others.map((o) => (
                          <li key={o.evaluation_id}>
                            <Link
                              href={href(o.evaluation_id)}
                              className="font-mono text-xs"
                            >
                              {o.revision || o.evaluated_on ? (
                                <RevisionAndDate
                                  revision={o.revision}
                                  evaluatedOn={o.evaluated_on}
                                />
                              ) : (
                                label(evaluationStatus, o.status)
                              )}
                            </Link>
                            <span className="text-on-surface-variant">
                              {" "}
                              · {o.workspace_name ?? "Global"}
                              {o.recommendation &&
                                ` · ${label(recommendation, o.recommendation)}`}
                              {o.status !== "completed" &&
                                (o.revision || o.evaluated_on) &&
                                ` · ${label(evaluationStatus, o.status)}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </RowTitle>
                <Cell label="Ámbito" className="sm:whitespace-nowrap">
                  {e.workspace_name ?? "Global"}
                </Cell>
                <Cell label="Recomendación">
                  {e.recommendation ? (
                    <Badge status={e.recommendation}>
                      {label(recommendation, e.recommendation)}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </Cell>
                <Cell label="Decisión">
                  {e.decision ? (
                    <Badge status={e.decision}>
                      {label(recommendation, e.decision)}
                    </Badge>
                  ) : e.status === "completed" ? (
                    <Badge>Sin decidir</Badge>
                  ) : (
                    "—"
                  )}
                </Cell>
                <Cell label="Comprobaciones" className="text-sm">
                  {unchecked
                    ? "—"
                    : checksParts(e).map((part, i) => (
                        <Fragment key={part}>
                          {i > 0 && " · "}
                          <span className="whitespace-nowrap">{part}</span>
                        </Fragment>
                      ))}
                </Cell>
                <Cell
                  label="Cobertura (criterios)"
                  className="sm:whitespace-nowrap text-sm tabular-nums"
                >
                  {unchecked || e.criteria_without_check == null
                    ? "—"
                    : `${criteriaCount - e.criteria_without_check} de ${criteriaCount}`}
                </Cell>
              </Row>
            );
          })}
        </Table>
      )}
    </section>
  );
}
