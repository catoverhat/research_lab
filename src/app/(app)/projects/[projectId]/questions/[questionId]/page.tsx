import { notFound } from "next/navigation";
import { date, label, text, today } from "@/shared/format";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Badge } from "@/shared/ui/badge";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { Fact } from "@/shared/ui/fact";
import {
  ActionForm,
  DeleteButton,
  Field,
  Input,
  Select,
  SubmitButton,
  Textarea,
} from "@/shared/ui/form";
import { ExternalLinkIcon } from "@/shared/ui/icons";
import { Link } from "@/shared/ui/link";
import { labelVariants } from "@/shared/ui/label";
import { Panel, panelVariants } from "@/shared/ui/panel";
import { cn } from "@/shared/ui/cn";
import { Options } from "@/shared/ui/options";
import {
  removeApplication,
  removeOutcome,
  saveApplication,
  saveDecision,
  saveOutcome,
} from "@/modules/knowledge/actions";
import { loadQuestion, loadQuestionTitle } from "@/modules/knowledge/data";
import { neighbours, nextStep, overdue } from "@/modules/knowledge/list";
import {
  basisMeaning,
  outcome,
  outcomeTone,
  questionStatus,
  statementBasis,
} from "@/modules/knowledge/schema";

type Props = { params: Promise<{ projectId: string; questionId: string }> };

export async function generateMetadata({ params }: Props) {
  const { questionId } = await params;
  const supabase = await requireUser();
  if (!isId(questionId)) return { title: "Pregunta" };
  const q = await loadQuestionTitle(supabase, questionId);
  return {
    title: q ? `Pregunta ${q.position} · ${q.project_key}` : "Pregunta",
  };
}

export default async function QuestionPage({ params }: Props) {
  const { projectId, questionId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(questionId)) notFound();
  const r = await loadQuestion(supabase, projectId, questionId);
  if (!r) notFound();

  const { question: q, statements, options } = r;
  const recommended = options.find((o) => o.id === q.recommended_option_id);
  const chosen = options.find((o) => o.id === q.chosen_option_id);
  const { previous, nextOpen } = neighbours(r.siblings, q.position);
  const step = nextStep(r.status, q.review_on);
  const questionHref = (id: string) =>
    `/projects/${projectId}/questions/${id}` as const;

  return (
    <article className="space-y-6">
      <Breadcrumb
        trail={[
          { href: "/", label: "Proyectos" },
          {
            href: `/projects/${projectId}#preguntas`,
            label: r.projectKey,
            ariaLabel: `${r.projectKey}, sección Preguntas del proyecto`,
          },
        ]}
      >
        Pregunta {q.position}
      </Breadcrumb>

      <header className="space-y-3 border-b border-outline-variant pb-6">
        <p className={labelVariants()}>
          {r.projectKey} · Pregunta {q.position}
        </p>
        <h1 className="wrap-anywhere">
          {q.question}{" "}
          <Badge className="align-middle">
            {questionStatus[r.status as keyof typeof questionStatus]}
          </Badge>
        </h1>
        {q.context && (
          <p className="max-w-measure whitespace-pre-line wrap-anywhere text-on-surface-variant">
            {q.context}
          </p>
        )}
      </header>

      <nav
        aria-label="Otras preguntas"
        className="flex flex-wrap justify-between gap-3 print:hidden"
      >
        {previous ? (
          <Link href={questionHref(previous.question_id)}>
            ← Pregunta anterior
          </Link>
        ) : (
          <span />
        )}
        {nextOpen && (
          <Link href={questionHref(nextOpen.question_id)}>
            Siguiente abierta →
          </Link>
        )}
      </nav>

      <Panel aria-label="Resumen" role="region" className="space-y-3">
        <dl className="grid gap-4 md:grid-cols-2">
          <Fact name="Decisión">
            {q.decision ? (
              <>
                {q.decision}
                <span className="block text-sm text-on-surface-variant">
                  {chosen
                    ? `Opción elegida: ${chosen.position}. ${chosen.label}`
                    : "Sin opción concreta"}{" "}
                  · {date(q.decided_on)}
                </span>
              </>
            ) : (
              "—"
            )}
          </Fact>
          <Fact name="Aplicación">
            {q.applied_in ? (
              <>
                {q.applied_in}
                <span className="block text-sm text-on-surface-variant">
                  {date(q.applied_on)}
                </span>
              </>
            ) : (
              "—"
            )}
          </Fact>
          <Fact name="Resultado">
            {q.outcome ? (
              <>
                <Badge tone={outcomeTone[q.outcome]}>
                  {label(outcome, q.outcome)}
                </Badge>
                {q.outcome_notes && (
                  <span className="block">{q.outcome_notes}</span>
                )}
                <span className="block text-sm text-on-surface-variant">
                  Comprobado el {date(q.checked_on)}
                </span>
              </>
            ) : (
              "—"
            )}
          </Fact>
          <Fact name="Revisar">
            {date(q.review_on)}
            {overdue(q.review_on, today()) && (
              <span className="ml-2 text-sm font-semibold text-warning">
                Vencida
              </span>
            )}
          </Fact>
        </dl>
        {step && <p className="font-semibold">{step}</p>}
      </Panel>

      <section className="card" aria-labelledby="conocido">
        <h2 id="conocido">Lo que se sabe</h2>
        {statements.length === 0 ? (
          <p className="muted">
            Aún no hay afirmaciones: el agente las carga con un script.
          </p>
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(basisMeaning).map(([basis, meaning]) => (
                <Fact key={basis} name={label(statementBasis, basis)}>
                  <span className="text-sm text-on-surface-variant">
                    {meaning}
                  </span>
                </Fact>
              ))}
            </dl>
            <ol className="space-y-3">
              {statements.map((s) => (
                <li key={s.id} className={cn(panelVariants(), "space-y-3")}>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <Badge>{label(statementBasis, s.basis)}</Badge>
                    <p className="max-w-measure wrap-anywhere">
                      <span className="font-mono tabular-nums text-on-surface-variant">
                        {s.position}.
                      </span>{" "}
                      {s.statement}
                    </p>
                  </div>
                  <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Fact name="Fuente">
                      {s.source_url ? (
                        <a
                          href={s.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1"
                        >
                          {s.source_title ?? s.source_url}
                          <ExternalLinkIcon />
                          <span className="sr-only">
                            {" "}
                            (se abre en otra pestaña)
                          </span>
                        </a>
                      ) : (
                        text(s.source_title)
                      )}
                    </Fact>
                    <Fact name="Fecha de la fuente">{text(s.source_date)}</Fact>
                    {s.evidence && (
                      <Fact name="Dónde verlo">
                        <code className="font-mono text-xs">{s.evidence}</code>
                      </Fact>
                    )}
                    <Fact name="Anotada el">
                      <span className="font-mono tabular-nums">
                        {date(s.noted_on)}
                      </span>
                    </Fact>
                  </dl>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section className="card" aria-labelledby="opciones">
        <h2 id="opciones">Opciones</h2>
        {options.length === 0 ? (
          <p className="muted">
            Aún no hay opciones: el agente las carga con un script.
          </p>
        ) : (
          <ul className="space-y-3">
            {options.map((o) => (
              <li key={o.id} className={cn(panelVariants(), "space-y-3")}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="wrap-anywhere">
                    {o.position}. {o.label}
                  </h3>
                  {o.id === q.recommended_option_id && (
                    <Badge>Recomendada</Badge>
                  )}
                  {o.id === q.chosen_option_id && (
                    <Badge tone="success">Elegida</Badge>
                  )}
                </div>
                <dl className="grid gap-3 md:grid-cols-3">
                  <Fact name="Cómo se haría">{text(o.how)}</Fact>
                  <Fact name="A favor">{text(o.pros)}</Fact>
                  <Fact name="En contra">{text(o.cons)}</Fact>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="recomendacion">
        <h2 id="recomendacion">Recomendación</h2>
        {q.recommendation ? (
          <>
            {recommended && (
              <p className="muted">
                Opción recomendada: {recommended.position}. {recommended.label}
              </p>
            )}
            <p className="max-w-measure whitespace-pre-line wrap-anywhere">
              {q.recommendation}
            </p>
          </>
        ) : (
          <p className="muted">El agente aún no ha recomendado nada.</p>
        )}
      </section>

      <section
        className="card bg-surface-container-low"
        aria-labelledby="decision"
      >
        <h2 id="decision">Decisión</h2>
        <ActionForm
          action={saveDecision.bind(null, q.id)}
          warnUnsaved
          className="form-grid"
        >
          {options.length > 0 && (
            <Field label="Opción elegida" name="chosen_option_id">
              <Select
                name="chosen_option_id"
                defaultValue={q.chosen_option_id ?? ""}
              >
                <option value="">Sin opción concreta</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.position}. {o.label}
                    {o.id === q.recommended_option_id && " (recomendada)"}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field
            label="Decisión"
            name="decision"
            hint={
              q.applied_in
                ? "Para volver a «Abierta», quita antes la aplicación."
                : "Vacía el campo para volver a «Abierta»; también se borran la opción y la fecha."
            }
            wide
          >
            <Textarea
              name="decision"
              rows={3}
              defaultValue={q.decision ?? ""}
            />
          </Field>
          <Field
            label="Fecha de la decisión"
            name="decided_on"
            hint="Solo se guarda con una decisión."
          >
            <Input
              type="date"
              name="decided_on"
              defaultValue={q.decided_on ?? today()}
            />
          </Field>
          <Field
            label="Revisar"
            name="review_on"
            hint="Cuándo volver a mirarla, porque sus fuentes pueden dejar de valer. Opcional."
          >
            <Input
              type="date"
              name="review_on"
              defaultValue={q.review_on ?? ""}
            />
          </Field>
          <div className="sm:col-span-full">
            <SubmitButton>Guardar decisión</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <section
        className="card bg-surface-container-low"
        aria-labelledby="aplicacion"
      >
        <h2 id="aplicacion" tabIndex={-1}>
          Aplicación
        </h2>
        {!q.decision ? (
          <p className="muted">
            Primero va la decisión: regístrala arriba y después podrás anotar
            dónde la aplicaste.
          </p>
        ) : (
          <>
            <ActionForm
              action={saveApplication.bind(null, q.id)}
              warnUnsaved
              className="form-grid"
            >
              <Field
                label="Dónde"
                name="applied_in"
                hint="Un commit, una pantalla, un documento."
                wide
              >
                <Input
                  name="applied_in"
                  required
                  defaultValue={q.applied_in ?? ""}
                />
              </Field>
              <Field label="Cuándo" name="applied_on">
                <Input
                  type="date"
                  name="applied_on"
                  required
                  defaultValue={q.applied_on ?? today()}
                />
              </Field>
              <div className="sm:col-span-full">
                <SubmitButton>Guardar aplicación</SubmitButton>
              </div>
            </ActionForm>
            {q.applied_in && q.outcome && (
              <p className="muted">
                Para quitar la aplicación, borra antes el resultado.
              </p>
            )}
            {q.applied_in && !q.outcome && (
              <DeleteButton
                action={removeApplication.bind(null, q.id)}
                confirm="¿Quitar la aplicación?"
                consequence="La pregunta vuelve a «Decidida»."
              >
                Quitar aplicación
              </DeleteButton>
            )}
          </>
        )}
      </section>

      <section
        className="card bg-surface-container-low"
        aria-labelledby="resultado"
      >
        <h2 id="resultado" tabIndex={-1}>
          Resultado
        </h2>
        {!q.applied_in ? (
          <p className="muted">
            Primero va la aplicación: anota dónde la aplicaste y después podrás
            registrar qué pasó.
          </p>
        ) : (
          <>
            <ActionForm
              action={saveOutcome.bind(null, q.id)}
              warnUnsaved
              className="form-grid"
            >
              <Field label="Resultado" name="outcome">
                <Select name="outcome" required defaultValue={q.outcome ?? ""}>
                  <option value="">Elige el resultado</option>
                  <Options labels={outcome} />
                </Select>
              </Field>
              <Field label="Cuándo se comprobó" name="checked_on">
                <Input
                  type="date"
                  name="checked_on"
                  required
                  defaultValue={q.checked_on ?? today()}
                />
              </Field>
              <Field label="Notas" name="outcome_notes" wide>
                <Textarea
                  name="outcome_notes"
                  rows={3}
                  defaultValue={q.outcome_notes ?? ""}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-full">
                <SubmitButton>Guardar resultado</SubmitButton>
                {q.outcome && (
                  <Badge tone={outcomeTone[q.outcome]}>
                    {label(outcome, q.outcome)}
                  </Badge>
                )}
              </div>
            </ActionForm>
            {q.outcome && (
              <DeleteButton
                action={removeOutcome.bind(null, q.id)}
                confirm="¿Borrar el resultado?"
                consequence="La pregunta vuelve a «Aplicada». También se borran sus notas."
              >
                Borrar resultado
              </DeleteButton>
            )}
          </>
        )}
      </section>
    </article>
  );
}
