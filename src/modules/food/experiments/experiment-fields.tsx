import type { Tables } from "@/shared/database/database.types";
import { Field, Input, Select, Textarea } from "@/shared/ui/form";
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
  experiment,
  formulations,
  hypotheses,
  references,
  suggestion,
}: {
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
