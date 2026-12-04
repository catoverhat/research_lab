import Link from "next/link";
import { Constants } from "@/shared/database/database.types";
import { date, label } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { badgeClass } from "@/shared/ui/badge";
import { checksSummary, shortRevision } from "./checks";
import { evaluationStatus, recommendation } from "./schema";

const criteriaCount = Constants.public.Enums.tool_criterion.length;

export async function EvaluationsSection({ supabase, projectId }: { supabase: Client; projectId: string }) {
  const evaluations = must(
    await supabase
      .from("v_tool_evaluation_summary")
      .select("*")
      .eq("project_id", projectId)
      .order("evaluated_on", { ascending: false, nullsFirst: false })
      .order("tool_name"),
  ).toSorted((a, b) => Number(a.status === "planned") - Number(b.status === "planned")); // planned last (the sort is stable)

  return (
    <section id="evaluaciones" className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>Evaluaciones</h2>
        <span className="muted">De la más reciente a la más antigua; planificadas al final.</span>
      </div>
      {evaluations.length === 0 ? (
        <p className="muted">Aún no hay evaluaciones.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Herramienta</th>
                <th>Ámbito</th>
                <th>Revisión</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Recomendación</th>
                <th>Decisión</th>
                <th>Comprobaciones</th>
                <th>Cobertura</th>
              </tr>
            </thead>
            <tbody>
              {evaluations.map((e) => (
                <tr key={e.evaluation_id}>
                  <td className="sm:whitespace-nowrap">
                    <Link href={`/projects/${projectId}/evaluations/${e.evaluation_id}`}>{e.tool_name}</Link>
                  </td>
                  <td data-label="Ámbito">{e.workspace_name ?? "Global"}</td>
                  <td data-label="Revisión" title={e.revision ?? undefined}>
                    {e.revision ? <code className="font-mono text-xs">{shortRevision(e.revision)}</code> : "—"}
                  </td>
                  <td data-label="Fecha">{e.evaluated_on ? <span className="font-mono text-xs tabular-nums">{date(e.evaluated_on)}</span> : "—"}</td>
                  <td data-label="Estado">
                    <span className={badgeClass(e.status)}>{label(evaluationStatus, e.status)}</span>
                  </td>
                  <td data-label="Recomendación">
                    {e.recommendation ? <span className={badgeClass(e.recommendation)}>{label(recommendation, e.recommendation)}</span> : "—"}
                  </td>
                  <td data-label="Decisión">
                    {e.decision ? (
                      <span className={badgeClass(e.decision)}>{label(recommendation, e.decision)}</span>
                    ) : e.status === "completed" ? (
                      "Sin decidir"
                    ) : (
                      "—"
                    )}
                  </td>
                  <td data-label="Comprobaciones" className="sm:whitespace-nowrap text-sm">
                    {e.status === "planned" ? "—" : checksSummary(e)}
                  </td>
                  <td data-label="Cobertura" className={`sm:whitespace-nowrap text-sm tabular-nums ${e.criteria_without_check ? "text-warning" : ""}`}>
                    {e.criteria_without_check == null ? "—" : `${criteriaCount - e.criteria_without_check} de ${criteriaCount}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
