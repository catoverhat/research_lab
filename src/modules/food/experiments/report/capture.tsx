import { addFinding, deleteFinding, updateHypothesisStatus } from "@/core/findings/actions";
import { evidenceLevel, hypothesisStatus } from "@/core/findings/schema";
import { dash, text } from "@/shared/format";
import { ActionForm, ChoiceField, Field, SubmitButton } from "@/shared/ui/form";
import { Options } from "@/shared/ui/options";
import { deleteEvaluation, saveEvaluation } from "../actions";
import { attributeLabel, byAttribute, defaultAttributes, isLiking, jarPrompt, scaleHint, scaleOf, scalePoints, scoreText } from "../sensory";
import type { ExperimentReport } from "./data";

/** Scores by evaluator (rows) and attribute (columns): the raw data behind the statistics. */
export function EvaluationsTable({ r, experimentId }: { r: ExperimentReport; experimentId: string }) {
  if (r.evaluations.length === 0) return null;
  const attributes = [...new Set(r.evaluations.map((e) => e.attribute))].sort(byAttribute);
  const evaluators = [...new Set(r.evaluations.map((e) => e.evaluator))];
  const score = (evaluator: string, attribute: string) => {
    const e = r.evaluations.find((e) => e.evaluator === evaluator && e.attribute === attribute);
    return e ? scoreText(scaleOf(e.attribute), e.score, 0) : dash;
  };
  return (
    <div className="table-scroll">
      <table className="tabular-nums">
        <caption className="pb-2 text-left text-sm text-on-surface-variant">
          Notas por evaluador: agrado de 1 a 9; ajuste de −2 a +2 (0 = justo)
        </caption>
        <thead>
          <tr>
            <th>Evaluador</th>
            {attributes.map((a) => (
              <th key={a}>{attributeLabel(a)}</th>
            ))}
            <th>Comentario</th>
            <th className="no-print">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {evaluators.map((ev) => (
            <tr key={ev}>
              <td>{ev}</td>
              {attributes.map((a) => (
                <td data-label={attributeLabel(a)} key={a}>{score(ev, a)}</td>
              ))}
              <td data-label="Comentario" className="whitespace-pre-line">{text(r.evaluations.find((e) => e.evaluator === ev && e.comment)?.comment)}</td>
              <td className="no-print text-right">
                <ActionForm
                  action={deleteEvaluation.bind(null, experimentId, ev)}
                  confirm={`¿Borrar todas las notas de ${ev} en este experimento?`}
                >
                  <SubmitButton className="btn btn-danger">
                    Borrar<span className="sr-only"> las notas de {ev}</span>
                  </SubmitButton>
                </ActionForm>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * One evaluator's scores; blank means not scored. Re-sending an evaluator corrects their scores.
 * The signed-in person is proposed as evaluator until they have scored this run, so entering
 * someone else's scores next never overwrites their own by accident.
 */
export function EvaluationForm({ r, experimentId, me }: { r: ExperimentReport; experimentId: string; me: string }) {
  const attributes = [...new Set([...defaultAttributes, ...r.knownAttributes])];
  const evaluators = [...new Set(r.evaluations.map((e) => e.evaluator))];
  const scoreField = (a: string) => {
    const liking = isLiking(a);
    return (
      <ChoiceField
        key={a}
        label={attributeLabel(a)}
        name={`score__${a}`}
        hint={scaleHint(a)}
        options={scalePoints[liking ? "hedonic" : "jar"]}
        empty="Sin evaluar"
        inline={!liking}
      />
    );
  };
  return (
    <ActionForm action={saveEvaluation.bind(null, experimentId)} className="form-grid" resetOnSuccess>
      <Field
        label="Evaluador"
        name="evaluator"
        hint="Quien prueba y puntúa (no quien preparó la receta). Usa un código, como P1, si la cata es anónima. Si ya evaluó, sustituye su evaluación anterior."
      >
        <input name="evaluator" list="evaluator-names" autoComplete="off" required defaultValue={evaluators.includes(me) ? "" : me} />
      </Field>
      <datalist id="evaluator-names">
        {evaluators.map((e) => (
          <option key={e} value={e} />
        ))}
      </datalist>
      <p className="muted sm:col-span-full">Elige la frase que mejor lo dice. «Sin evaluar» no cuenta como nota.</p>
      <fieldset className="grid gap-4 sm:col-span-full sm:grid-cols-2 lg:grid-cols-3">
        <legend className="mb-1 font-semibold">Agrado: cuánto te gusta</legend>
        {attributes.filter(isLiking).map(scoreField)}
      </fieldset>
      <fieldset className="grid gap-4 sm:col-span-full sm:grid-cols-2">
        <legend className="mb-1 font-semibold">Ajuste: cómo está, frente a como te gusta</legend>
        <p className="muted sm:col-span-full">{jarPrompt}</p>
        {attributes.filter((a) => !isLiking(a)).map(scoreField)}
        {[1, 2].map((n) => (
          <div key={n} className="grid gap-2">
            <Field label={`Otro atributo ${n}`} name={`extra_attribute_${n}`}>
              <input name={`extra_attribute_${n}`} autoComplete="off" />
            </Field>
            <ChoiceField label={`Ajuste del atributo ${n}`} name={`extra_score_${n}`} options={scalePoints.jar} empty="Sin evaluar" inline />
          </div>
        ))}
      </fieldset>
      <Field label="Comentario" name="comment" wide>
        <textarea name="comment" rows={2} />
      </Field>
      <div>
        <SubmitButton>Guardar evaluación</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ConclusionForm({ r, projectId, experimentId }: { r: ExperimentReport; projectId: string; experimentId: string }) {
  return (
    <ActionForm action={addFinding.bind(null, projectId, experimentId)} className="form-grid" resetOnSuccess>
      <Field label="Conclusión" name="statement" wide hint="Lo que muestran los resultados, en una o dos frases.">
        <textarea name="statement" rows={2} required />
      </Field>
      <Field label="Nivel de evidencia" name="evidence_level" hint="Confirmado solo si está comprobado y es repetible.">
        <select name="evidence_level" defaultValue="preliminary">
          <Options labels={evidenceLevel} />
        </select>
      </Field>
      <Field label="Hipótesis" name="hypothesis_id">
        <select name="hypothesis_id" defaultValue={r.experiment.hypothesis_id ?? ""}>
          <option value="">Ninguna</option>
          {r.hypotheses.map((h) => (
            <option key={h.id} value={h.id}>
              {h.statement.length > 80 ? `${h.statement.slice(0, 80)}…` : h.statement}
            </option>
          ))}
        </select>
      </Field>
      <div>
        <SubmitButton>Añadir conclusión</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function FindingDelete({ id }: { id: string }) {
  return (
    <ActionForm action={deleteFinding.bind(null, id)} confirm="¿Borrar esta conclusión?" className="no-print">
      <SubmitButton className="btn btn-danger">
        Borrar<span className="sr-only"> esta conclusión</span>
      </SubmitButton>
    </ActionForm>
  );
}

/** The verdict on the experiment's hypothesis, set where the evidence is. */
export function VerdictForm({ r }: { r: ExperimentReport }) {
  if (!r.hypothesis) return null;
  return (
    <ActionForm action={updateHypothesisStatus.bind(null, r.hypothesis.id)} className="no-print flex flex-wrap items-end gap-2">
      <Field label="Cambiar el veredicto de la hipótesis" name="status">
        <select name="status" defaultValue={r.hypothesis.status}>
          <Options labels={hypothesisStatus} />
        </select>
      </Field>
      <SubmitButton className="btn btn-secondary">Guardar veredicto</SubmitButton>
    </ActionForm>
  );
}
