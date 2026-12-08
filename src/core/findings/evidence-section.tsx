import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import { label } from "@/shared/format";
import type { Client } from "@/shared/supabase/server";
import {
  ActionForm,
  DeleteButton,
  Field,
  SubmitButton,
  Textarea,
} from "@/shared/ui/form";
import {
  createHypothesis,
  deleteHypothesis,
  updateHypothesis,
} from "./actions";
import { loadEvidence } from "./data";
import { evidenceLevel, hypothesisStatus } from "./schema";

function HypothesisFields({
  hypothesis,
}: {
  hypothesis?: { statement: string; rationale: string | null };
}) {
  return (
    <>
      <Field label="Enunciado" name="statement" wide>
        <Textarea
          name="statement"
          rows={2}
          required
          defaultValue={hypothesis?.statement}
        />
      </Field>
      <Field
        label="Razonamiento"
        name="rationale"
        hint="Por qué lo esperas. Es opcional."
        wide
      >
        <Textarea
          name="rationale"
          rows={3}
          defaultValue={hypothesis?.rationale ?? ""}
        />
      </Field>
    </>
  );
}

/** The project's state of knowledge: each hypothesis with its verdict, the conclusions by strength of evidence. */
export async function EvidenceSection({
  supabase,
  projectId,
}: {
  supabase: Client;
  projectId: string;
}) {
  const { hypotheses: hs, findings: fs } = await loadEvidence(
    supabase,
    projectId,
  );
  const byStatus = Object.keys(hypothesisStatus)
    .map((s) => [s, hs.filter((h) => h.status === s).length] as const)
    .filter(([, n]) => n > 0);
  // Strongest evidence first (the order of the labels).
  const byLevel = Object.keys(evidenceLevel)
    .map(
      (level) => [level, fs.filter((f) => f.evidence_level === level)] as const,
    )
    .filter(([, list]) => list.length > 0);

  return (
    <section
      id="hipotesis"
      className="card scroll-mt-4"
      aria-labelledby="evidence"
    >
      <h2 id="evidence">Hipótesis y conclusiones</h2>
      {hs.length === 0 && (
        <p className="muted">
          {fs.length === 0 && "Aún no hay hipótesis ni conclusiones. "}
          Una hipótesis es lo que esperas que pase y quieres poner a prueba;
          escríbela antes del resultado.
          {fs.length === 0 &&
            " Las conclusiones se añaden desde el informe de un experimento."}
        </p>
      )}
      {hs.length > 0 && (
        <div className="space-y-2">
          <h3>Hipótesis</h3>
          <p className="text-sm text-on-surface-variant">
            {byStatus
              .map(([s, n]) => `${label(hypothesisStatus, s)}: ${n}`)
              .join(" · ")}
          </p>
          <ul className="max-w-measure space-y-4 text-sm">
            {hs.map((h) => (
              <li
                key={h.id}
                className="space-y-1 border-t border-outline-variant pt-4 first:border-t-0 first:pt-0"
              >
                <div className="flex items-start gap-2">
                  <Badge status={h.status} className="shrink-0">
                    {label(hypothesisStatus, h.status)}
                  </Badge>
                  <span>{h.statement}</span>
                </div>
                {h.rationale && (
                  <p className="muted">Razonamiento: {h.rationale}</p>
                )}
                {h.frozen ? (
                  <p className="muted">
                    Un experimento realizado la puso a prueba: su enunciado y su
                    razonamiento ya no cambian, para que no se reescriban tras
                    ver el resultado. El veredicto se cambia en el informe del
                    experimento. No se borra.
                  </p>
                ) : (
                  h.hasExperiments && (
                    <p className="muted">
                      Se edita, pero no se borra: la pone a prueba un
                      experimento.
                    </p>
                  )
                )}
                <div className="flex flex-wrap items-start gap-3">
                  {!h.frozen && (
                    <details className="min-w-0 flex-1 basis-40 open:basis-full">
                      <summary>
                        Editar
                        <span className="sr-only">
                          {" "}
                          la hipótesis «{h.statement.slice(0, 60)}»
                        </span>
                      </summary>
                      <ActionForm
                        action={updateHypothesis.bind(null, h.id)}
                        warnUnsaved
                        className="form-grid pt-3"
                      >
                        <HypothesisFields hypothesis={h} />
                        <div>
                          <SubmitButton>Guardar</SubmitButton>
                        </div>
                      </ActionForm>
                    </details>
                  )}
                  {!h.hasExperiments && (
                    <DeleteButton
                      action={deleteHypothesis.bind(null, h.id)}
                      confirm={`¿Borrar la hipótesis «${h.statement}»?`}
                      consequence="Las conclusiones que la citan se quedan sin hipótesis."
                      target={`la hipótesis ${h.statement}`}
                    >
                      Borrar
                    </DeleteButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <details open={hs.length === 0 || undefined}>
        <summary>Nueva hipótesis</summary>
        <ActionForm
          action={createHypothesis.bind(null, projectId)}
          warnUnsaved
          resetOnSuccess
          className="form-grid pt-3"
        >
          <HypothesisFields />
          <div>
            <SubmitButton>Añadir hipótesis</SubmitButton>
          </div>
        </ActionForm>
      </details>
      {byLevel.map(([level, list]) => (
        <div key={level} className="space-y-2">
          <h3>
            Conclusiones: {label(evidenceLevel, level).toLowerCase()}{" "}
            <span className="text-sm font-normal text-on-surface-variant">
              ({list.length})
            </span>
          </h3>
          <ul className="max-w-measure space-y-2 text-sm">
            {list.map((f) => {
              const run = f.experiments?.formulations;
              return (
                <li key={f.id}>
                  {f.statement}
                  {f.experiment_id && (
                    <>
                      {" "}
                      <Link
                        href={`/projects/${projectId}/experiments/${f.experiment_id}`}
                      >
                        (ver experimento{run && ` ${run.code} v${run.version}`})
                      </Link>
                    </>
                  )}
                  {f.tool_evaluation_id && (
                    <>
                      {" "}
                      <Link
                        href={`/projects/${projectId}/evaluations/${f.tool_evaluation_id}`}
                      >
                        (ver evaluación
                        {f.tool_evaluations?.tools &&
                          ` de ${f.tool_evaluations.tools.name}`}
                        )
                      </Link>
                    </>
                  )}
                  {f.hypotheses && (
                    <p className="muted">
                      Sobre la hipótesis «{f.hypotheses.statement}»
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
