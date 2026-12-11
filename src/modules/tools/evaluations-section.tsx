import { Link } from "@/shared/ui/link";
import { Fragment } from "react";
import { Constants } from "@/shared/database/database.types";
import { date, label, shortRevision } from "@/shared/format";
import { Badge } from "@/shared/ui/badge";
import {
  PendingLinkReporter,
  PendingList,
  PendingScope,
  PendingStatus,
} from "@/shared/ui/pending-results";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import type z from "zod";
import { checksParts } from "./checks";
import type { loadToolCatalog } from "./data";
import FilterForm from "./filter-form";
import { listTools, newVersion, toolFilter, type toolFilters } from "./list";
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

export function EvaluationsSection({
  projectId,
  catalog,
  filters,
}: {
  projectId: string;
  catalog: Awaited<ReturnType<typeof loadToolCatalog>>;
  filters: z.infer<typeof toolFilters>;
}) {
  const { tools: all, evaluations } = catalog;
  const { shown, found, counts } = listTools(all, filters);
  const href = (id: string | null) =>
    `/projects/${projectId}/evaluations/${id}` as const;
  const { q, filtro } = filters;
  const filtered = q.trim() !== "" || Boolean(filtro);
  const plural = (n: number) =>
    `${n} ${n === 1 ? "herramienta" : "herramientas"}`;
  const applied = [q.trim(), filtro && toolFilter[filtro]]
    .filter(Boolean)
    .map((s) => `«${s}»`)
    .join(" y ");
  const status =
    shown.length === 0
      ? `Ninguna herramienta coincide con ${applied}`
      : filtered
        ? `${shown.length} de ${plural(all.length)} con ${applied}`
        : `${plural(all.length)} · ${evaluations} ${evaluations === 1 ? "evaluación" : "evaluaciones"}`;

  return (
    <section id="evaluaciones" className="card scroll-mt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>Evaluaciones</h2>
        {all.length > 0 && (
          <span className="muted">
            Cada fila es una herramienta, con su última evaluación realizada o,
            si no tiene, la planificada.
          </span>
        )}
      </div>
      {all.length === 0 ? (
        <p className="muted">
          Aún no hay evaluaciones. Por ahora se registran fuera de la app.
        </p>
      ) : (
        <PendingScope>
          <FilterForm
            projectId={projectId}
            filtro={filtro}
            orden={filters.orden}
            found={found}
            counts={counts}
          >
            <p className="text-sm font-semibold">
              <PendingStatus>{status}</PendingStatus>
              {filtered && (
                <>
                  {" · "}
                  <Link href={`/projects/${projectId}`}>
                    Limpiar
                    <PendingLinkReporter />
                  </Link>
                </>
              )}
            </p>
          </FilterForm>
          <PendingList>
            {shown.length > 0 && (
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
                {shown.map(({ current: e, others, adoptions, latest }) => {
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
                        {adoptions.length > 0 && (
                          <span className="block text-xs font-normal text-on-surface-variant">
                            En uso:{" "}
                            {adoptions
                              .map((a) =>
                                [
                                  a.workspace_name ?? "Global",
                                  shortRevision(a.version),
                                ]
                                  .filter(Boolean)
                                  .join(" "),
                              )
                              .join(" · ")}
                          </span>
                        )}
                        {newVersion(latest, e.revision) && (
                          <Badge tone="warning" className="mt-1 font-normal">
                            Nueva versión
                            <span className="sr-only">: </span>
                            <span className="ml-1 font-mono">
                              {shortRevision(latest)}
                            </span>
                          </Badge>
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
                                <span className="whitespace-nowrap">
                                  {part}
                                </span>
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
          </PendingList>
        </PendingScope>
      )}
    </section>
  );
}
