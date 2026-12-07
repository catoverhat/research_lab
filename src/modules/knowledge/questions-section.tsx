import Form from "next/form";
import { date, text, today } from "@/shared/format";
import type { Client } from "@/shared/supabase/server";
import { Badge } from "@/shared/ui/badge";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Field } from "@/shared/ui/form";
import { Link } from "@/shared/ui/link";
import {
  PendingList,
  PendingReporter,
  PendingScope,
  PendingStatus,
} from "@/shared/ui/pending-results";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { loadQuestions } from "./data";
import { listQuestions, overdue } from "./list";
import { outcome, outcomeTone, questionStatus } from "./schema";

export async function QuestionsSection({
  supabase,
  projectId,
  estado,
}: {
  supabase: Client;
  projectId: string;
  estado: string | undefined;
}) {
  const questions = await loadQuestions(supabase, projectId);
  const { shown, counts } = listQuestions(questions, estado);

  return (
    <section id="preguntas" className="card scroll-mt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>Preguntas</h2>
      </div>
      {questions.length === 0 ? (
        <>
          <p className="muted">Aún no hay preguntas en este proyecto.</p>
          <p className="muted">
            Cuando el agente las cargue, las decidirás aquí una a una.
          </p>
        </>
      ) : (
        <PendingScope>
          <search>
            <Form action={`/projects/${projectId}`} replace scroll={false}>
              <div className="w-full sm:w-60">
                <Field label="Estado" name="estado">
                  <FilterSelect name="estado" defaultValue={estado ?? ""}>
                    <option value="">{`Todas (${questions.length})`}</option>
                    {Object.entries(questionStatus).map(([key, name]) => (
                      <option key={key} value={key}>
                        {`${name} (${counts[key as keyof typeof counts]})`}
                      </option>
                    ))}
                  </FilterSelect>
                </Field>
              </div>
              <PendingReporter />
            </Form>
          </search>
          <p className="muted">
            <PendingStatus>
              {estado
                ? `${shown.length} de ${questions.length} preguntas`
                : `${questions.length} ${questions.length === 1 ? "pregunta" : "preguntas"}`}
            </PendingStatus>
          </p>
          <PendingList>
            {shown.length === 0 ? (
              <p className="muted">
                No hay preguntas en este estado. Cambia el filtro para ver las
                demás.
              </p>
            ) : (
              <Table
                head={
                  <>
                    <th>Pregunta</th>
                    <th>Estado</th>
                    <th>Decisión</th>
                    <th>Resultado</th>
                    <th>Revisar</th>
                  </>
                }
              >
                {shown.map((q) => (
                  <Row key={q.question_id}>
                    <RowTitle className="sm:min-w-64">
                      <Link
                        href={`/projects/${projectId}/questions/${q.question_id}`}
                      >
                        <span className="font-mono tabular-nums">
                          {q.position}.
                        </span>{" "}
                        {q.question}
                      </Link>
                    </RowTitle>
                    <Cell label="Estado">
                      <Badge>
                        {
                          questionStatus[
                            q.status as keyof typeof questionStatus
                          ]
                        }
                      </Badge>
                    </Cell>
                    <Cell label="Decisión" className="sm:min-w-64">
                      <span className="line-clamp-2">{text(q.decision)}</span>
                    </Cell>
                    <Cell label="Resultado">
                      {q.outcome ? (
                        <Badge tone={outcomeTone[q.outcome]}>
                          {outcome[q.outcome as keyof typeof outcome]}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </Cell>
                    <Cell label="Revisar" className="sm:whitespace-nowrap">
                      {date(q.review_on)}
                      {overdue(q.review_on, today()) && (
                        <span className="block text-xs font-semibold text-warning">
                          Vencida
                        </span>
                      )}
                    </Cell>
                  </Row>
                ))}
              </Table>
            )}
          </PendingList>
        </PendingScope>
      )}
    </section>
  );
}
