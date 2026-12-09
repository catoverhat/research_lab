import { Link } from "@/shared/ui/link";
import { notFound } from "next/navigation";
import { Constants } from "@/shared/database/database.types";
import { evidenceLevel } from "@/core/findings/schema";
import { date, label, shortRevision, text, today } from "@/shared/format";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Badge } from "@/shared/ui/badge";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { Fact } from "@/shared/ui/fact";
import {
  ActionForm,
  Field,
  Input,
  Select,
  SubmitButton,
} from "@/shared/ui/form";
import { ExternalLinkIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/ui/cn";
import { labelVariants } from "@/shared/ui/label";
import { panelVariants } from "@/shared/ui/panel";
import { Options } from "@/shared/ui/options";
import { PrintButton } from "@/shared/ui/print-button";
import { StatTile } from "@/shared/ui/stat-tile";
import { updateDecision } from "@/modules/tools/actions";
import {
  checksBreakdown,
  criterionSummary,
  groupByCriterion,
  undeterminedOnly,
} from "@/modules/tools/checks";
import { loadEvaluation } from "@/modules/tools/evaluation/data";
import {
  checkBasis,
  checkResult,
  criterion,
  evaluationStatus,
  recommendation,
  toolKind,
} from "@/modules/tools/schema";

type Props = { params: Promise<{ projectId: string; evaluationId: string }> };

export async function generateMetadata({ params }: Props) {
  const { projectId, evaluationId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(evaluationId)) return { title: "Evaluación" };
  const { data } = await supabase
    .from("tool_evaluations")
    .select("revision, evaluated_on, tools(name)")
    .eq("id", evaluationId)
    .eq("project_id", projectId)
    .maybeSingle();
  // Name, revision and day tell the saved PDFs of two revisions apart.
  const parts = data?.tools
    ? [
        data.tools.name,
        shortRevision(data.revision),
        data.evaluated_on && date(data.evaluated_on),
      ]
    : [];
  return {
    title: data?.tools
      ? `${parts.filter(Boolean).join(" · ")} · Evaluación`
      : "Evaluación",
  };
}

const criteriaCount = Constants.public.Enums.tool_criterion.length;

/** «Evaluación del 12/10/2026 (3.0.0)», a link to another evaluation, maybe of another project. */
function EvaluationLink({
  e,
}: {
  e: {
    id: string;
    project_id: string;
    revision: string | null;
    evaluated_on: string | null;
  };
}) {
  return (
    <Link href={`/projects/${e.project_id}/evaluations/${e.id}`}>
      {e.evaluated_on
        ? `Evaluación del ${date(e.evaluated_on)}`
        : "Evaluación sin fecha"}
      {e.revision && (
        <>
          {" "}
          (<code className="font-mono">{shortRevision(e.revision)}</code>)
        </>
      )}
    </Link>
  );
}

/** «recomendó Adoptar · decidiste Solo una parte»: what changed since or after this evaluation. */
const verdict = (e: {
  recommendation: string | null;
  decision: string | null;
}) =>
  [
    e.recommendation && `recomendó ${label(recommendation, e.recommendation)}`,
    e.decision && `decidiste ${label(recommendation, e.decision)}`,
  ]
    .filter(Boolean)
    .join(" · ");

export default async function EvaluationPage({ params }: Props) {
  const { projectId, evaluationId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(evaluationId)) notFound();
  const r = await loadEvaluation(supabase, projectId, evaluationId);
  if (!r) notFound();

  const { evaluation: e, tool, summary: s } = r;
  const previous = e.baseline;
  const planned = e.status === "planned";
  const completed = e.status === "completed";
  // Nothing was checked in an evaluation that was not carried out: unknown, not zero.
  const unchecked = !completed && !s.checks;
  const withoutCheck = s.criteria_without_check;
  const undetermined = undeterminedOnly(r.checks);
  const noDecision = <Badge>Sin decidir</Badge>;

  return (
    <article className="report space-y-6">
      <Breadcrumb
        trail={[
          { href: "/", label: "Proyectos" },
          {
            href: `/projects/${projectId}#evaluaciones`,
            label: r.projectKey,
            ariaLabel: `${r.projectKey}, sección Evaluaciones del proyecto`,
          },
        ]}
      >
        Evaluación
      </Breadcrumb>

      <header className="space-y-4 border-b border-outline-variant pb-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className={labelVariants()}>Evaluación de herramienta</p>
            <h1 className="wrap-anywhere">
              {tool.name}{" "}
              <Badge status={e.status} className="align-middle">
                {label(evaluationStatus, e.status)}
              </Badge>
            </h1>
            {/* Revision and day tell this evaluation apart from the tool's others. */}
            {(e.revision || e.evaluated_on) && (
              <p className="font-mono text-sm text-on-surface-variant tabular-nums wrap-anywhere">
                {[shortRevision(e.revision), date(e.evaluated_on, "")]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <p className="flex flex-wrap items-center gap-x-3 text-on-surface-variant">
              <span>
                Tipo: {label(toolKind, tool.kind)} · Licencia:{" "}
                {text(tool.license)} · Mantenedor: {text(tool.maintainer)}
              </span>
              {tool.repo_url && (
                <a
                  href={tool.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1"
                >
                  Código fuente
                  <ExternalLinkIcon />
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              )}
            </p>
          </div>
          <PrintButton />
        </div>
        <div className="space-y-1">
          <p id="pregunta" className={labelVariants()}>
            Pregunta
          </p>
          <blockquote
            aria-labelledby="pregunta"
            className={cn(panelVariants(), "text-base")}
          >
            «{e.question}»
          </blockquote>
        </div>
      </header>

      {/* On a phone the two verdict tiles take the whole width (a badge such as «Adoptar con
          condiciones» does not fit half of it); the two figures share a row. */}
      <section
        aria-label="Resumen de la evaluación"
        className="grid grid-cols-2 gap-3 max-sm:[&>:nth-child(-n+2)]:col-span-2 lg:grid-cols-4"
      >
        <StatTile
          label="Recomendación"
          value={
            e.recommendation ? (
              <Badge status={e.recommendation}>
                {label(recommendation, e.recommendation)}
              </Badge>
            ) : (
              "—"
            )
          }
        />
        <StatTile
          label="Decisión"
          value={
            e.decision ? (
              <Badge status={e.decision}>
                {label(recommendation, e.decision)}
              </Badge>
            ) : completed ? (
              noDecision
            ) : (
              "—"
            )
          }
          detail={e.decision ? date(e.decided_on) : undefined}
        />
        <StatTile
          label="Comprobaciones"
          value={unchecked ? "—" : (s.checks ?? 0)}
          detail={unchecked ? undefined : checksBreakdown(s)}
        />
        <StatTile
          label="Cobertura"
          value={
            unchecked || withoutCheck == null ? (
              "—"
            ) : (
              <span className="font-sans tabular-nums">
                {criteriaCount - withoutCheck} de {criteriaCount}
              </span>
            )
          }
          detail={
            unchecked || withoutCheck == null ? undefined : (
              <>
                criterios
                {withoutCheck > 0 && (
                  <span className="text-warning">
                    {" "}
                    · {withoutCheck} sin comprobar
                  </span>
                )}
                {undetermined > 0 && ` · ${undetermined} sin determinar`}
                {withoutCheck === 0 && undetermined === 0 && " · Completa"}
              </>
            )
          }
        />
      </section>

      {completed && !s.checks && (
        <p className="notice">
          Sin comprobaciones registradas: la recomendación y la decisión no
          tienen base en esta evaluación.
        </p>
      )}

      {r.findings.length > 0 && (
        <section className="card report-section" aria-labelledby="hallazgos">
          <h2 id="hallazgos">Hallazgos</h2>
          <ul className="space-y-2">
            {r.findings.map((f) => (
              <li
                key={f.id}
                className={cn(
                  panelVariants(),
                  "criterion flex flex-wrap items-start justify-between gap-2",
                )}
              >
                <p className="max-w-measure">{f.statement}</p>
                <Badge status={f.evidence_level}>
                  {label(evidenceLevel, f.evidence_level)}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card report-section" aria-labelledby="ficha">
        <h2 id="ficha">Ficha</h2>
        <dl className="grid gap-4 md:grid-cols-2">
          {/* One column each: long conditions and limitations read at a measure, not across the card. */}
          <Fact name="Condiciones">{text(e.conditions)}</Fact>
          <Fact name="Limitaciones">{text(e.limitations)}</Fact>
          <Fact name="Ámbito">{e.workspaces?.name ?? "Global"}</Fact>
          <Fact name="Revisión">
            {e.revision ? <code className="break-all">{e.revision}</code> : "—"}
          </Fact>
          <Fact name="Evaluación anterior">
            {previous ? (
              <>
                <EvaluationLink e={previous} />
                {verdict(previous) && ` · ${verdict(previous)}`}
              </>
            ) : (
              "—"
            )}
          </Fact>
          {r.next.length > 0 && (
            <Fact name="Evaluada otra vez en">
              <ul className="space-y-1">
                {r.next.map((n) => (
                  <li key={n.id}>
                    <EvaluationLink e={n} />
                    {verdict(n) && ` · ${verdict(n)}`}
                  </li>
                ))}
              </ul>
            </Fact>
          )}
          <Fact name="Notas">{text(e.notes)}</Fact>
        </dl>
      </section>

      <section className="space-y-4" aria-labelledby="comprobaciones">
        <h2 id="comprobaciones">Comprobaciones</h2>
        {r.checks.length === 0 ? (
          // How checks arrive; for a completed evaluation, the notice above says what it means.
          <p className="muted">
            Las comprobaciones se registran fuera de la app, junto con la
            evaluación.
          </p>
        ) : (
          groupByCriterion(r.checks).map((g, i) => (
            <div
              key={g.criterion}
              data-criterion={g.criterion}
              className="criterion space-y-2 rounded-md border border-outline-variant bg-surface-container-lowest p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3>
                  {i + 1}. {criterion[g.criterion]}
                </h3>
                <span className="text-sm text-on-surface-variant">
                  {criterionSummary(g.checks)}
                </span>
              </div>
              {g.checks.length > 0 && (
                <ul className="divide-y divide-outline-variant border-t border-outline-variant">
                  {g.checks.map((c) => (
                    <li
                      key={c.id}
                      className="criterion grid gap-2 py-3 last:pb-0 md:grid-cols-[150px_1fr]"
                    >
                      <div>
                        <Badge status={c.result}>
                          {c.result
                            ? label(checkResult, c.result)
                            : "Sin determinar"}
                        </Badge>
                      </div>
                      <div className="max-w-measure space-y-1 wrap-anywhere">
                        <p className="text-xs text-on-surface-variant">
                          Base: {label(checkBasis, c.basis)}
                        </p>
                        <p>{c.statement}</p>
                        {c.evidence && (
                          <p>
                            <code className="font-mono text-xs text-on-surface-variant">
                              {c.evidence}
                            </code>
                          </p>
                        )}
                        {c.tools && (
                          <p className="text-sm text-on-surface-variant">
                            Se solapa con: {c.tools.name}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
      </section>

      {/* The decision comes last: after the evidence it rests on. */}
      {e.status !== "cancelled" && (
        <section
          className="card print:hidden bg-surface-container-low"
          aria-labelledby="decision"
        >
          <h2 id="decision">Decisión</h2>
          {planned && (
            <p className="muted">
              Podrás decidir cuando la evaluación esté realizada.
            </p>
          )}
          {completed && (
            <ActionForm
              action={updateDecision.bind(null, e.id)}
              warnUnsaved
              className="flex flex-wrap items-end gap-4"
            >
              <Field label="Decisión" name="decision">
                <Select name="decision" defaultValue={e.decision ?? ""}>
                  <option value="">Sin decidir</option>
                  <Options labels={recommendation} />
                </Select>
              </Field>
              <Field label="Fecha de la decisión" name="decided_on">
                <Input
                  type="date"
                  name="decided_on"
                  required
                  defaultValue={e.decided_on ?? today()}
                  aria-describedby="decided-on-hint"
                />
              </Field>
              <SubmitButton className="self-end">Guardar decisión</SubmitButton>
              <p id="decided-on-hint" className="muted basis-full">
                Si eliges «Sin decidir», la fecha se ignora.
              </p>
            </ActionForm>
          )}
        </section>
      )}
    </article>
  );
}
