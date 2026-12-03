import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { evidenceLevel } from "@/core/findings/schema";
import { date, label, missing, text, today } from "@/shared/format";
import { requireUser } from "@/shared/supabase/server";
import { badgeClass } from "@/shared/ui/badge";
import { ActionForm, Field, SubmitButton } from "@/shared/ui/form";
import { Options } from "@/shared/ui/options";
import { updateDecision } from "@/modules/tools/actions";
import { checksSummary, groupByCriterion } from "@/modules/tools/checks";
import { loadEvaluation } from "@/modules/tools/evaluation/data";
import { checkBasis, checkResult, criterion, evaluationStatus, recommendation, toolKind } from "@/modules/tools/schema";

type Props = { params: Promise<{ projectId: string; evaluationId: string }> };

export async function generateMetadata({ params }: Props) {
  const { projectId, evaluationId } = await params;
  const supabase = await requireUser();
  const { data } = await supabase.from("tool_evaluations").select("tools(name)").eq("id", evaluationId).eq("project_id", projectId).maybeSingle();
  return { title: data?.tools ? `${data.tools.name} · Evaluación` : "Evaluación" };
}

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs font-semibold text-on-surface-variant">{name}</dt>
    <dd className="whitespace-pre-line break-words">{children}</dd>
  </div>
);

export default async function EvaluationPage({ params }: Props) {
  const { projectId, evaluationId } = await params;
  const supabase = await requireUser();
  const r = await loadEvaluation(supabase, projectId, evaluationId);
  if (!r) notFound();

  const { evaluation: e, tool, summary: s } = r;
  const decision = e.decision ? `${label(recommendation, e.decision)} · ${date(e.decided_on)}` : "Sin decidir";

  return (
    <article className="report space-y-6">
      <p className="muted no-print">
        <Link href={`/projects/${projectId}#evaluaciones`}>{r.projectTitle}</Link>
      </p>
      <header className="space-y-1">
        <p className="text-xs font-semibold text-on-surface-variant">Evaluación de herramienta</p>
        <h1>
          {tool.name} <span className={`${badgeClass(e.status)} align-middle`}>{label(evaluationStatus, e.status)}</span>
        </h1>
        <p className="text-on-surface-variant">
          {label(toolKind, tool.kind)}
          {tool.repo_url && (
            <>
              {" · "}
              <a href={tool.repo_url} target="_blank" rel="noreferrer">
                Repositorio<span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </>
          )}
          {" · Licencia: "}
          {text(tool.license)}
          {" · Mantenedor: "}
          {text(tool.maintainer)}
        </p>
      </header>

      <section className="card report-section" aria-labelledby="ficha">
        <h2 id="ficha">Ficha</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <Fact name="Pregunta">{e.question}</Fact>
          <Fact name="Ámbito">{e.workspaces?.name ?? "Global"}</Fact>
          <Fact name="Revisión">{e.revision ? <code className="break-all">{e.revision}</code> : "—"}</Fact>
          <Fact name="Fecha">{date(e.evaluated_on)}</Fact>
          <Fact name="Estado">{label(evaluationStatus, e.status)}</Fact>
          <Fact name="Recomendación">{label(recommendation, e.recommendation)}</Fact>
          <Fact name="Condiciones">{text(e.conditions)}</Fact>
          <Fact name="Limitaciones">{text(e.limitations)}</Fact>
          <Fact name="Notas">{text(e.notes)}</Fact>
          <Fact name="Evaluación anterior">
            {e.baseline_evaluation_id ? (
              <Link href={`/projects/${projectId}/evaluations/${e.baseline_evaluation_id}`}>Ver evaluación anterior</Link>
            ) : (
              "—"
            )}
          </Fact>
        </dl>
      </section>

      <section className="card report-section" aria-labelledby="decision">
        <h2 id="decision">Decisión</h2>
        <p>{decision}</p>
        {e.status === "planned" && <p className="muted">Podrás decidir cuando la evaluación esté realizada.</p>}
        {e.status === "completed" && (
          <ActionForm action={updateDecision.bind(null, e.id)} className="no-print flex flex-wrap items-end gap-2">
            <Field label="Decisión" name="decision">
              <select name="decision" defaultValue={e.decision ?? ""}>
                <option value="">Sin decidir</option>
                <Options labels={recommendation} />
              </select>
            </Field>
            <Field label="Fecha de la decisión" name="decided_on" hint="La fecha solo se guarda con una decisión.">
              <input type="date" name="decided_on" required defaultValue={e.decided_on ?? today()} />
            </Field>
            <SubmitButton className="btn btn-secondary">Guardar decisión</SubmitButton>
          </ActionForm>
        )}
      </section>

      <section className="card report-section" aria-labelledby="comprobaciones">
        <h2 id="comprobaciones">Comprobaciones</h2>
        <p className="muted">
          {checksSummary(s)} ·{" "}
          {s.criteria_without_check ? missing(s.criteria_without_check, "criterio") : "cobertura completa"}
        </p>
        {groupByCriterion(r.checks).map((g) => (
          <div key={g.criterion} data-criterion={g.criterion} className="space-y-2">
            <h3>{criterion[g.criterion]}</h3>
            {g.checks.length === 0 ? (
              <p className="muted">Sin comprobar</p>
            ) : (
              <ul className="space-y-2">
                {g.checks.map((c) => (
                  <li key={c.id} className="space-y-1">
                    <p>
                      <span className={badgeClass(c.result)}>{c.result ? label(checkResult, c.result) : "Sin determinar"}</span>{" "}
                      <span className="text-xs text-on-surface-variant">{label(checkBasis, c.basis)}</span>
                    </p>
                    <p>{c.statement}</p>
                    {c.evidence && (
                      <p className="text-sm">
                        <code className="break-all">{c.evidence}</code>
                      </p>
                    )}
                    {c.tools && <p className="text-sm text-on-surface-variant">Se solapa con: {c.tools.name}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      {r.findings.length > 0 && (
        <section className="card report-section" aria-labelledby="hallazgos">
          <h2 id="hallazgos">Hallazgos</h2>
          <ul className="space-y-2">
            {r.findings.map((f) => (
              <li key={f.id}>
                {f.statement} <span className={badgeClass(f.evidence_level)}>{label(evidenceLevel, f.evidence_level)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
