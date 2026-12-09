import { Link } from "@/shared/ui/link";
import { buttonVariants } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { notFound } from "next/navigation";
import { date, label, missing, money, num, signed } from "@/shared/format";
import { displayName, sessionClaims } from "@/core/auth/user";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { ArrivalDetails } from "@/shared/ui/arrival-details";
import { ActionForm, DeleteButton, SubmitButton } from "@/shared/ui/form";
import { CompareIcon } from "@/shared/ui/icons";
import { labelVariants } from "@/shared/ui/label";
import { PrintButton } from "@/shared/ui/print-button";
import { StatTile, trendOf } from "@/shared/ui/stat-tile";
import {
  deleteExperiment,
  updateExperiment,
} from "@/modules/food/experiments/actions";
import { ExperimentFields } from "@/modules/food/experiments/experiment-fields";
import {
  ConclusionForm,
  EvaluationForm,
  EvaluationsTable,
  FindingDelete,
  VerdictForm,
} from "@/modules/food/experiments/report/capture";
import { comparable, delta } from "@/modules/food/experiments/report/compare";
import { loadExperimentReport } from "@/modules/food/experiments/report/data";
import {
  ConclusionsSection,
  DesignSection,
  HypothesisSection,
  LimitationsSection,
  MethodSection,
  ObservationsSection,
  ResultsSection,
  runLabel,
} from "@/modules/food/experiments/report/sections";
import {
  experimentStatus,
  isRecorded,
} from "@/modules/food/experiments/schema";
import { scaleRange } from "@/modules/food/experiments/sensory";

type Props = {
  params: Promise<{ projectId: string; experimentId: string }>;
  searchParams?: Promise<{ abrir?: string | string[] }>;
};

// The tab and the printed/saved PDF are named after the run, so several reports can be told apart.
export async function generateMetadata({ params }: Props) {
  const { projectId, experimentId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(experimentId)) return { title: "Experimento" };
  const { data } = await supabase
    .from("experiments")
    .select("performed_on, formulations(code, version)")
    .eq("id", experimentId)
    .maybeSingle();
  const f = data?.formulations;
  return {
    title: f
      ? `${f.code} v${f.version} · ${date(data.performed_on, "sin fecha")} · Informe de experimento`
      : "Experimento",
  };
}

export default async function ExperimentPage({ params, searchParams }: Props) {
  const { projectId, experimentId } = await params;
  // `?abrir=<panel id>`: a link in the report opens that «Registrar datos» panel.
  const { abrir } = (await searchParams) ?? {};
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(experimentId)) notFound();
  const [r, claims] = await Promise.all([
    loadExperimentReport(supabase, projectId, experimentId),
    sessionClaims(supabase),
  ]);
  const me = displayName(claims);
  if (!r) notFound();

  const { experiment: e, summary: s, reference: ref, formulation: f } = r;
  const overall = r.sensory.find((x) => x.attribute === "overall");
  const refOverall = r.referenceSensory.find((x) => x.attribute === "overall");
  const scoreDiff = delta(overall?.avg, refOverall?.avg);
  const costDiff = delta(s.cost_per_serving, ref?.cost_per_serving);
  const scoreJudged = comparable(
    { evaluations: overall?.evaluations },
    { evaluations: refOverall?.evaluations },
  );
  const costJudged = comparable(
    { partial: !!s.ingredients_without_price },
    { partial: !!ref?.ingredients_without_price },
  );
  const evaluators = new Set(r.evaluations.map((x) => x.evaluator)).size;
  const recorded = isRecorded(e.status);
  // `as const` keeps the template type, so typedRoutes can check the route.
  const compareHref =
    `/projects/${projectId}/compare?e=${experimentId}${ref ? `&e=${ref.experiment_id}` : ""}` as const;

  return (
    <article className="report space-y-6">
      <Breadcrumb
        trail={[
          { href: "/", label: "Proyectos" },
          {
            href: `/projects/${projectId}#experimentos`,
            label: r.projectKey,
            ariaLabel: `${r.projectKey}, sección Experimentos del proyecto`,
          },
          {
            href: `/projects/${projectId}/formulations/${f.id}`,
            label: `${f.code} v${f.version}`,
          },
        ]}
      >
        Experimento
      </Breadcrumb>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className={labelVariants()}>Informe de experimento</p>
          <h1 className="wrap-anywhere">
            {f.code} v{f.version} · {date(e.performed_on, "sin fecha")}{" "}
            <Badge status={e.status} className="align-middle">
              {label(experimentStatus, e.status)}
            </Badge>
          </h1>
          {f.name && <p className="text-on-surface-variant">{f.name}</p>}
          <p className="muted">Proyecto: {r.projectTitle}</p>
        </div>
        {/* The main action is what is still missing: the scores of a recorded run without any. */}
        <div className="print:hidden flex flex-wrap gap-2">
          {recorded && r.evaluations.length === 0 && (
            <Link
              href={`/projects/${projectId}/experiments/${experimentId}?abrir=capture-evaluation#capture-evaluation`}
              className={buttonVariants()}
            >
              Registrar evaluación
            </Link>
          )}
          <Link
            href={compareHref}
            className={buttonVariants({ variant: "secondary" })}
          >
            <CompareIcon />
            Comparar
          </Link>
          <PrintButton />
        </div>
      </header>

      {!recorded && (
        <p role="status" className="notice">
          <strong>{label(experimentStatus, e.status)}:</strong> aún no hay
          resultados.
          {e.status === "planned" &&
            " Al marcarlo realizado o fallido se pueden registrar las evaluaciones."}
        </p>
      )}

      <section
        aria-label="Cifras clave"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <StatTile
          label="Nota global"
          value={
            overall ? `${num(overall.avg, 1)} / ${scaleRange.hedonic.max}` : "—"
          }
          detail={
            overall
              ? `${overall.evaluations} ${overall.evaluations === 1 ? "evaluación" : "evaluaciones"} · desv. ${num(overall.stddev, 2)}`
              : "Sin evaluar"
          }
          trend={trendOf(
            scoreDiff?.abs ?? null,
            signed(scoreDiff?.abs, 1),
            true,
            scoreJudged,
          )}
        />
        <StatTile
          label="Coste por ración"
          value={money(s.cost_per_serving)}
          detail={
            <>
              Precios del {date(s.performed_on, "día de hoy")}
              {!!s.ingredients_without_price && (
                <span className="text-warning">
                  {" "}
                  · {missing(s.ingredients_without_price, "precio")} a esa fecha
                </span>
              )}
            </>
          }
          trend={trendOf(
            costDiff?.abs ?? null,
            money(Math.abs(costDiff?.abs ?? 0)),
            false,
            costJudged,
          )}
        />
        <StatTile
          label="Evaluadores"
          value={evaluators}
          detail={`${r.evaluations.length} ${r.evaluations.length === 1 ? "nota registrada" : "notas registradas"}`}
        />
        <StatTile
          label="Referencia"
          value={ref ? `${ref.code} v${ref.version}` : "—"}
          detail={ref ? date(ref.performed_on, "sin fecha") : "Sin referencia"}
        />
      </section>

      <HypothesisSection r={r} projectId={projectId} />
      <DesignSection r={r} projectId={projectId} />
      <MethodSection r={r} projectId={projectId} />
      <ResultsSection
        r={r}
        projectId={projectId}
        evaluationsTable={
          <EvaluationsTable r={r} experimentId={experimentId} />
        }
      />
      <ObservationsSection r={r} />
      <ConclusionsSection
        r={r}
        projectId={projectId}
        findingActions={(id) => <FindingDelete id={id} />}
        verdictForm={<VerdictForm r={r} />}
      />
      <LimitationsSection r={r} />

      <div className="print:hidden space-y-4">
        <h2>Registrar datos</h2>
        {recorded ? (
          <ArrivalDetails
            id="capture-evaluation"
            className="card"
            open={abrir === "capture-evaluation"}
          >
            <summary>Registrar evaluación sensorial</summary>
            <EvaluationForm r={r} experimentId={experimentId} me={me} />
          </ArrivalDetails>
        ) : (
          <p className="muted">
            La evaluación sensorial se registra cuando el experimento está
            realizado o fallido.
          </p>
        )}
        <ArrivalDetails
          id="capture-conclusion"
          className="card"
          open={abrir === "capture-conclusion"}
        >
          <summary>Añadir conclusión</summary>
          <ConclusionForm
            r={r}
            projectId={projectId}
            experimentId={experimentId}
          />
        </ArrivalDetails>
        <ArrivalDetails
          id="capture-edit"
          className="card"
          open={abrir === "capture-edit"}
        >
          <summary>Editar datos del experimento</summary>
          <ActionForm
            action={updateExperiment.bind(null, e.id)}
            warnUnsaved
            className="form-grid"
          >
            <ExperimentFields
              projectId={projectId}
              experiment={e}
              hypotheses={r.hypotheses}
              references={r.otherRuns.flatMap((run) =>
                run.experiment_id
                  ? [{ id: run.experiment_id, label: runLabel(run) }]
                  : [],
              )}
              suggestion={
                r.suggestedReference
                  ? runLabel(r.suggestedReference)
                  : undefined
              }
            />
            <div>
              <SubmitButton>Guardar</SubmitButton>
            </div>
          </ActionForm>
          <DeleteButton
            action={deleteExperiment.bind(null, e.id, projectId)}
            className="danger-zone"
            confirm="¿Borrar este experimento?"
            consequence={`También se borran las notas de sus evaluadores; sus conclusiones se conservan, sin experimento.${recorded ? " Si era el único experimento realizado o fallido de su receta, la receta vuelve a poder cambiar de ingredientes." : ""}`}
          >
            Borrar experimento
          </DeleteButton>
        </ArrivalDetails>
      </div>
    </article>
  );
}
