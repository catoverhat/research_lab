import type { Tables } from "@/shared/database/database.types";
import { Field, Input, Select, Textarea } from "@/shared/ui/form";
import { labelVariants } from "@/shared/ui/label";
import { Link } from "@/shared/ui/link";
import { Options } from "@/shared/ui/options";
import { experimentStatus, isRecorded, recordedStatus } from "./schema";

type Formulation = {
  id: string;
  code: string;
  version: number;
  name: string | null;
};
type Hypothesis = { id: string; statement: string };

/**
 * The recipe is chosen once: moving a run to another recipe would rewrite its history.
 * `references` (edit only) are the runs it can be compared with; `suggestion` is a hint, never preselected.
 */
export function ExperimentFields({
  projectId,
  experiment,
  formulations,
  hypotheses,
  references,
  suggestion,
}: {
  projectId: string;
  experiment?: Tables<"experiments">;
  formulations?: Formulation[];
  hypotheses: Hypothesis[];
  references?: { id: string; label: string }[];
  suggestion?: string;
}) {
  return (
    <>
      {formulations && (
        <Field label="Receta" name="formulation_id">
          <Select name="formulation_id" required defaultValue="">
            <option value="" disabled>
              Elige una receta
            </option>
            {formulations.map((f) => (
              <option key={f.id} value={f.id}>
                {f.code} v{f.version}
                {f.name && ` · ${f.name}`}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {experiment?.hypothesis_id && isRecorded(experiment.status) ? (
        // The database does not let a performed experiment change its hypothesis.
        <div className="field">
          <input
            type="hidden"
            name="hypothesis_id"
            value={experiment.hypothesis_id}
          />
          <dl>
            <dt className={labelVariants()}>Hipótesis que pone a prueba</dt>
            <dd>
              {hypotheses.find((h) => h.id === experiment.hypothesis_id)
                ?.statement ?? "—"}
            </dd>
          </dl>
          <p className="muted">
            Ya realizado: la hipótesis que puso a prueba no cambia.
          </p>
        </div>
      ) : hypotheses.length === 0 ? (
        <p className="muted">
          Este proyecto aún no tiene hipótesis. Escríbela antes de realizar el
          experimento, en{" "}
          <Link href={`/projects/${projectId}#hipotesis`}>
            «Hipótesis y conclusiones»
          </Link>
          .
        </p>
      ) : (
        <Field label="Hipótesis que pone a prueba" name="hypothesis_id">
          <Select
            name="hypothesis_id"
            defaultValue={experiment?.hypothesis_id ?? ""}
          >
            <option value="">Ninguna</option>
            {hypotheses.map((h) => (
              <option key={h.id} value={h.id}>
                {h.statement.length > 90
                  ? `${h.statement.slice(0, 90)}…`
                  : h.statement}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {references && (
        <Field
          label="Comparar con (referencia)"
          name="baseline_experiment_id"
          hint={
            suggestion
              ? `Sugerencia: ${suggestion}.`
              : "El control contra el que se leen los resultados."
          }
        >
          <Select
            name="baseline_experiment_id"
            defaultValue={experiment?.baseline_experiment_id ?? ""}
          >
            <option value="">Sin referencia</option>
            {references.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field
        label="Estado"
        name="status"
        hint="Al marcarlo realizado o fallido, la composición de la receta queda congelada y el estado no vuelve atrás."
      >
        <Select name="status" defaultValue={experiment?.status ?? "planned"}>
          <Options
            labels={
              experiment && isRecorded(experiment.status)
                ? recordedStatus
                : experimentStatus
            }
          />
        </Select>
      </Field>
      <Field label="Fecha de realización" name="performed_on">
        <Input
          name="performed_on"
          type="date"
          defaultValue={experiment?.performed_on ?? ""}
        />
      </Field>
      <Field label="Condiciones" name="conditions" wide>
        <Textarea
          name="conditions"
          rows={3}
          defaultValue={experiment?.conditions ?? ""}
        />
      </Field>
      <Field label="Observaciones" name="observations" wide>
        <Textarea
          name="observations"
          rows={4}
          defaultValue={experiment?.observations ?? ""}
        />
      </Field>
    </>
  );
}
