import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import type { ReactNode } from "react";
import { evidenceLevel, hypothesisStatus } from "@/core/findings/schema";
import { DotScale } from "@/shared/charts/dot-scale";
import { LockIcon } from "@/shared/ui/icons";
import {
  dash,
  date,
  label,
  missing,
  money,
  num,
  percent,
  productLabel,
  signed,
  text,
  unitLabel,
} from "@/shared/format";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import {
  experimentStatus,
  isRecorded,
} from "@/modules/food/experiments/schema";
import {
  attributeLabel,
  scaleName,
  scaleNote,
  scaleRange,
  scoreText,
  type Scale,
} from "@/modules/food/experiments/sensory";
import {
  compositionDiff,
  delta,
  sensoryRows,
  type SensoryRow,
} from "./compare";
import type { ExperimentReport } from "./data";

type Run = ExperimentReport["summary"];

export const runLabel = (r: Run) =>
  `${r.code} v${r.version} · ${date(r.performed_on, "sin fecha")} · ${label(experimentStatus, r.status)}`;

/** A link that opens one of the page's «Registrar datos» panels (by its id) and lands on it. */
function CaptureLink({
  projectId,
  r,
  panel,
  children,
}: {
  projectId: string;
  r: ExperimentReport;
  panel: "capture-evaluation" | "capture-conclusion" | "capture-edit";
  children: ReactNode;
}) {
  return (
    <Link
      href={
        `/projects/${projectId}/experiments/${r.experiment.id}?abrir=${panel}#${panel}` as const
      }
    >
      {children}
    </Link>
  );
}

export function Section({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card report-section" aria-labelledby={`section-${n}`}>
      <h2 id={`section-${n}`} tabIndex={-1}>
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}

const changeLabel = {
  changed: "Cambia",
  added: "Nuevo",
  removed: "Quitado",
  same: "Igual",
};

export function HypothesisSection({
  r,
  projectId,
}: {
  r: ExperimentReport;
  projectId: string;
}) {
  const h = r.hypothesis;
  return (
    <Section n={1} title="Objetivo e hipótesis">
      {h ? (
        <div className="space-y-1">
          <p className="border-l-4 border-primary pl-3 text-base">
            {h.statement}
          </p>
          {h.rationale && (
            <p className="muted whitespace-pre-line">{h.rationale}</p>
          )}
        </div>
      ) : (
        <p className="muted">
          Este experimento no tiene una hipótesis vinculada.
          <span className="print:hidden">
            {" "}
            Se elige en{" "}
            <CaptureLink projectId={projectId} r={r} panel="capture-edit">
              Editar datos del experimento
            </CaptureLink>
            .
          </span>
        </p>
      )}
    </Section>
  );
}

export function DesignSection({
  r,
  projectId,
}: {
  r: ExperimentReport;
  projectId: string;
}) {
  const diff = compositionDiff(r.currentLines, r.referenceLines);
  const isReplicate =
    r.reference !== null && diff.every((d) => d.change === "same");
  return (
    <Section n={2} title="Diseño">
      {r.reference ? (
        <p>
          Comparado con{" "}
          <Link
            href={`/projects/${projectId}/experiments/${r.reference.experiment_id}`}
          >
            {runLabel(r.reference)}
          </Link>
          .
        </p>
      ) : (
        <p className="muted">
          Sin referencia: los resultados no se comparan con un control.
          {r.suggestedReference && (
            <span className="print:hidden">
              {" "}
              Sugerencia: {runLabel(r.suggestedReference)} (versión anterior de
              esta receta).
            </span>
          )}
        </p>
      )}
      {r.reference &&
        (isReplicate ? (
          <p>Misma receta que la referencia: es una réplica del experimento.</p>
        ) : (
          <Table
            caption="Qué cambia respecto a la referencia"
            head={
              <>
                <th>Producto</th>
                <th>Referencia</th>
                <th>Este</th>
                <th>Cambio</th>
              </>
            }
          >
            {diff.map((d) => (
              <Row
                key={d.productId}
                className={
                  d.change === "same" ? "text-on-surface-variant" : undefined
                }
              >
                <RowTitle>{d.label}</RowTitle>
                <Cell label="Referencia" className="tabular-nums">
                  {d.reference == null
                    ? "—"
                    : `${num(d.reference)} ${unitLabel(d.unit)}`}
                </Cell>
                <Cell label="Este" className="tabular-nums">
                  {d.current == null
                    ? "—"
                    : `${num(d.current)} ${unitLabel(d.unit)}`}
                </Cell>
                <Cell label="Cambio">
                  {d.change === "same" ? (
                    changeLabel.same
                  ) : (
                    <Badge tone="warning">
                      {changeLabel[d.change]}
                      {d.change === "changed" &&
                        ` (${signed((d.current ?? 0) - (d.reference ?? 0))} ${unitLabel(d.unit)})`}
                    </Badge>
                  )}
                </Cell>
              </Row>
            ))}
          </Table>
        ))}
    </Section>
  );
}

/** Name-value pairs without a header: one experiment, no reference to set against it. */
function Pairs({ rows }: { rows: [string, string][] }) {
  return (
    <table className="tabular-nums">
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}>
            <th>{name}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Free text as written, or a plain "not recorded" (reads right on paper, unlike a lone dash). */
function Prose({ value, empty }: { value: string | null; empty: string }) {
  return value ? (
    <p className="max-w-measure whitespace-pre-line">{value}</p>
  ) : (
    <p className="muted">{empty}</p>
  );
}

export function MethodSection({
  r,
  projectId,
}: {
  r: ExperimentReport;
  projectId: string;
}) {
  const f = r.formulation;
  return (
    <Section n={3} title="Materiales y método">
      {isRecorded(r.experiment.status) && (
        <p className="notice flex items-start gap-2">
          <LockIcon className="mt-0.5 text-primary" />
          <span>
            La composición quedó congelada al registrar el experimento: un
            cambio se hace en una versión nueva de la receta.{" "}
            <Link
              href={`/projects/${projectId}/formulations/${f.id}`}
              className="print:hidden"
            >
              Ver la receta
            </Link>
          </span>
        </p>
      )}
      <Table
        caption={
          <>
            Receta {f.code} v{f.version}
            {f.name && ` · ${f.name}`}
            {f.servings &&
              ` · ${num(f.servings)} ${f.servings === 1 ? "ración" : "raciones"}`}
            {f.serving_size &&
              ` de ${num(f.serving_size)} ${unitLabel(f.serving_unit)}`}
          </>
        }
        head={
          <>
            <th>Producto</th>
            <th>Cantidad</th>
            <th>Notas</th>
          </>
        }
      >
        {r.composition.map((l) => (
          <Row key={l.product_id}>
            <RowTitle>{l.products ? productLabel(l.products) : "—"}</RowTitle>
            <Cell
              label="Cantidad"
              className="tabular-nums sm:whitespace-nowrap"
            >
              {num(l.quantity)} {unitLabel(l.products?.unit)}
            </Cell>
            <Cell label="Notas" className="whitespace-pre-line">
              {text(l.notes)}
            </Cell>
          </Row>
        ))}
      </Table>
      <div>
        <h3>Preparación</h3>
        <Prose value={f.instructions} empty="No registrada." />
      </div>
      <div>
        <h3>Condiciones</h3>
        <Prose value={r.experiment.conditions} empty="No registradas." />
      </div>
    </Section>
  );
}

const nutrients = [
  ["energy_kcal", "Energía", "kcal"],
  ["fat_g", "Grasas", "g"],
  ["saturated_fat_g", "Saturadas", "g"],
  ["carbohydrates_g", "Carbohidratos", "g"],
  ["sugars_g", "Azúcares", "g"],
  ["fiber_g", "Fibra", "g"],
  ["protein_g", "Proteína", "g"],
  ["sodium_mg", "Sodio", "mg"],
] as const;

function Diff({
  current,
  reference,
  money: isMoney,
  unit,
  digits = 1,
  noPercent,
}: {
  current: number | null;
  reference: number | null;
  money?: boolean;
  unit?: string;
  digits?: number;
  /** Points of a rating scale: a percentage of them means nothing. */
  noPercent?: boolean;
}) {
  const d = delta(current, reference);
  if (!d) return <>—</>;
  const sign = d.abs < 0 ? "−" : d.abs > 0 ? "+" : "";
  const abs = isMoney
    ? `${sign}${money(Math.abs(d.abs))}`
    : `${signed(d.abs, digits)}${unit ? ` ${unit}` : ""}`;
  return (
    <>
      {abs}
      {d.pct != null && !noPercent && (
        <span className="text-on-surface-variant"> ({percent(d.pct)})</span>
      )}
    </>
  );
}

/**
 * One scale's results: its chart and the table twin. JAR rows count the answers on each side of
 * "justo" and carry no difference to the reference: closer to 0 is better, so a signed difference
 * would not say whether it improved (the chart shows both means).
 */
function ScaleResults({
  scale,
  rows,
  referenceLabel,
}: {
  scale: Scale;
  rows: SensoryRow[];
  referenceLabel?: string;
}) {
  const { min, max, center } = scaleRange[scale];
  const jar = scale === "jar";
  const hasRef = !!referenceLabel;
  return (
    <div className="space-y-2">
      <h4 className="font-semibold">{scaleName[scale]}</h4>
      <p className="muted">{scaleNote[scale]}</p>
      <DotScale
        caption={`Media por atributo y rango de las notas${hasRef ? ", frente a la referencia" : ""}${
          jar
            ? ". A la izquierda de «justo», le falta; a la derecha, se pasa"
            : ""
        }`}
        referenceLabel={referenceLabel}
        domain={[min, max]}
        center={center}
        centerLabel={jar ? "Justo" : undefined}
        signed={jar}
        rows={rows.map((s) => ({
          label: attributeLabel(s.attribute),
          value: s.avg,
          min: s.min,
          max: s.max,
          reference: s.reference,
        }))}
      />
      <Table
        head={
          <>
            <th>Atributo</th>
            <th>Evaluaciones</th>
            {jar && <th>Le falta</th>}
            {jar && <th>Justo</th>}
            {jar && <th>Se pasa</th>}
            <th>Media</th>
            <th>Rango</th>
            {!jar && <th>Desv. típica</th>}
            {hasRef && <th>Referencia</th>}
            {hasRef && !jar && <th>Diferencia</th>}
          </>
        }
        className="tabular-nums"
      >
        {rows.map((s) => (
          <Row key={s.attribute}>
            <RowTitle>{attributeLabel(s.attribute)}</RowTitle>
            <Cell label="Evaluaciones">{s.evaluations}</Cell>
            {jar && <Cell label="Le falta">{s.tooLittle ?? dash}</Cell>}
            {jar && <Cell label="Justo">{s.justRight ?? dash}</Cell>}
            {jar && <Cell label="Se pasa">{s.tooMuch ?? dash}</Cell>}
            <Cell label="Media">{scoreText(scale, s.avg)}</Cell>
            <Cell label="Rango">
              {scoreText(scale, s.min)} a {scoreText(scale, s.max)}
            </Cell>
            {!jar && <Cell label="Desv. típica">{num(s.stddev, 2)}</Cell>}
            {hasRef && (
              <Cell label="Referencia">{scoreText(scale, s.reference)}</Cell>
            )}
            {hasRef && !jar && (
              <Cell label="Diferencia">
                <Diff current={s.avg} reference={s.reference} noPercent />
              </Cell>
            )}
          </Row>
        ))}
      </Table>
    </div>
  );
}

const prices = (withoutPrice: number | null) =>
  withoutPrice ? missing(withoutPrice, "precio") : "Completos";

export function ResultsSection({
  r,
  projectId,
  evaluationsTable,
}: {
  r: ExperimentReport;
  projectId: string;
  evaluationsTable: ReactNode;
}) {
  const rows = sensoryRows(r.sensory, r.referenceSensory);
  const ref = r.reference;
  const n = r.nutrition;
  const refLabel = ref
    ? `${ref.code} v${ref.version}, ${date(ref.performed_on, "sin fecha")}`
    : undefined;
  return (
    <Section n={4} title="Resultados">
      <div className="space-y-3">
        <h3>Evaluación sensorial</h3>
        {rows.length === 0 ? (
          <p className="muted">
            Sin evaluaciones todavía.
            <span className="print:hidden">
              {" "}
              Se registran en{" "}
              <CaptureLink
                projectId={projectId}
                r={r}
                panel="capture-evaluation"
              >
                Registrar evaluación sensorial
              </CaptureLink>
              .
            </span>
          </p>
        ) : (
          (["hedonic", "jar"] as const).map((scale) => {
            const scaleRows = rows.filter((s) => s.scale === scale);
            return (
              scaleRows.length > 0 && (
                <ScaleResults
                  key={scale}
                  scale={scale}
                  rows={scaleRows}
                  referenceLabel={refLabel}
                />
              )
            );
          })
        )}
        {evaluationsTable}
      </div>

      <div className="space-y-2">
        <h3>Coste a precios de su fecha</h3>
        <p className="muted">
          Precios del {date(r.summary.performed_on, "día de hoy")}
          {ref &&
            `; la referencia, con los del ${date(ref.performed_on, "día de hoy")}`}
          .
          {ref &&
            ref.performed_on !== r.summary.performed_on &&
            " La diferencia incluye los cambios de precio entre esas fechas, no solo los de la receta."}
        </p>
        {ref ? (
          <Table
            head={
              <>
                <th>
                  <span className="sr-only">Coste</span>
                </th>
                <th>Este experimento</th>
                <th>Referencia</th>
                <th>Diferencia</th>
              </>
            }
            className="tabular-nums"
          >
            <Row>
              <RowTitle as="th">Lote</RowTitle>
              <Cell label="Este experimento">
                {money(r.summary.total_cost)}
              </Cell>
              <Cell label="Referencia">{money(ref.total_cost)}</Cell>
              <Cell label="Diferencia">
                <Diff
                  current={r.summary.total_cost}
                  reference={ref.total_cost}
                  money
                />
              </Cell>
            </Row>
            <Row>
              <RowTitle as="th">Por ración</RowTitle>
              <Cell label="Este experimento">
                {money(r.summary.cost_per_serving)}
              </Cell>
              <Cell label="Referencia">{money(ref.cost_per_serving)}</Cell>
              <Cell label="Diferencia">
                <Diff
                  current={r.summary.cost_per_serving}
                  reference={ref.cost_per_serving}
                  money
                />
              </Cell>
            </Row>
            <Row>
              <RowTitle as="th">Precios</RowTitle>
              <Cell label="Este experimento">
                {prices(r.summary.ingredients_without_price)}
              </Cell>
              <Cell label="Referencia">
                {prices(ref.ingredients_without_price)}
              </Cell>
              <td className="max-sm:hidden" />
            </Row>
          </Table>
        ) : (
          <Pairs
            rows={[
              ["Lote", money(r.summary.total_cost)],
              ["Por ración", money(r.summary.cost_per_serving)],
              ["Precios", prices(r.summary.ingredients_without_price)],
            ]}
          />
        )}
      </div>

      <div className="space-y-2">
        <h3>Nutrición por ración</h3>
        {n &&
          nutrients.some(
            ([key]) =>
              n[key] == null || (ref && r.referenceNutrition?.[key] == null),
          ) && (
            <p className="muted">
              «—»: algún ingrediente no tiene ese dato en su ficha (o no tiene
              ficha), así que no se suma.
            </p>
          )}
        {n && !ref ? (
          <Pairs
            rows={nutrients.map(([key, name, unit]) => [
              name,
              `${num(n[key], 1)}${n[key] != null ? ` ${unit}` : ""}`,
            ])}
          />
        ) : n ? (
          <Table
            head={
              <>
                <th>
                  <span className="sr-only">Nutriente</span>
                </th>
                <th>Este experimento</th>
                {ref && <th>Referencia</th>}
                {ref && <th>Diferencia</th>}
              </>
            }
            className="tabular-nums"
          >
            {nutrients.map(([key, name, unit]) => {
              const cur = n[key];
              const refValue = r.referenceNutrition?.[key] ?? null;
              return (
                <Row key={key}>
                  <RowTitle as="th">{name}</RowTitle>
                  <Cell label="Este experimento">
                    {num(cur, 1)} {cur != null && unit}
                  </Cell>
                  {ref && (
                    <Cell label="Referencia">
                      {num(refValue, 1)} {refValue != null && unit}
                    </Cell>
                  )}
                  {ref && (
                    <Cell label="Diferencia">
                      <Diff current={cur} reference={refValue} unit={unit} />
                    </Cell>
                  )}
                </Row>
              );
            })}
          </Table>
        ) : (
          <p className="muted">Sin datos nutricionales para esta receta.</p>
        )}
      </div>
    </Section>
  );
}

export function ObservationsSection({ r }: { r: ExperimentReport }) {
  return (
    <Section n={5} title="Observaciones">
      <Prose value={r.experiment.observations} empty="No registradas." />
    </Section>
  );
}

export function ConclusionsSection({
  r,
  projectId,
  findingActions,
  verdictForm,
}: {
  r: ExperimentReport;
  projectId: string;
  findingActions: (id: string) => ReactNode;
  verdictForm: ReactNode;
}) {
  return (
    <Section n={6} title="Conclusiones">
      {r.findings.length === 0 ? (
        <p className="muted">
          Sin conclusiones todavía.
          <span className="print:hidden">
            {" "}
            Se añaden en{" "}
            <CaptureLink projectId={projectId} r={r} panel="capture-conclusion">
              Añadir conclusión
            </CaptureLink>
            .
          </span>
        </p>
      ) : (
        <ul className="space-y-3">
          {r.findings.map((f) => (
            <li key={f.id} className="space-y-1">
              <p>
                <Badge status={f.evidence_level} className="mr-2">
                  {label(evidenceLevel, f.evidence_level)}
                </Badge>
                {f.statement}
              </p>
              {f.hypotheses && (
                <p className="muted">
                  Sobre la hipótesis «{f.hypotheses.statement}» (
                  {label(hypothesisStatus, f.hypotheses.status)})
                </p>
              )}
              {findingActions(f.id)}
            </li>
          ))}
        </ul>
      )}
      {r.hypothesis && (
        <p>
          Estado actual de la hipótesis (considera todos los experimentos):{" "}
          <Badge status={r.hypothesis.status}>
            {label(hypothesisStatus, r.hypothesis.status)}
          </Badge>
        </p>
      )}
      {verdictForm}
    </Section>
  );
}

/** What limits the reading of the results, derived from the data (never a judgment). */
export function LimitationsSection({ r }: { r: ExperimentReport }) {
  const evaluators = new Set(r.evaluations.map((e) => e.evaluator)).size;
  const ref = r.reference;
  const withoutSheet = (n: number) =>
    n === 1 ? "1 ingrediente no tiene" : `${n} ingredientes no tienen`;
  const items = [
    !ref && "Sin referencia: no hay un control con el que comparar.",
    !r.hypothesis && "Sin hipótesis vinculada.",
    !!r.summary.ingredients_without_price &&
      `El coste es parcial: ${missing(r.summary.ingredients_without_price, "precio")} a la fecha del experimento.`,
    !!r.nutrition?.ingredients_without_nutrition &&
      `La nutrición es parcial: ${withoutSheet(r.nutrition.ingredients_without_nutrition)} ficha nutricional.`,
    evaluators > 0 &&
      `Evaluado por ${evaluators} ${evaluators === 1 ? "persona" : "personas"}.`,
    r.sensory.some((s) => s.evaluations === 1) &&
      "Algunos atributos tienen una sola evaluación: sin dispersión.",
    r.evaluations.length === 0 && "Sin evaluación sensorial.",
    // The comparison is only as good as its weaker side.
    !!ref?.ingredients_without_price &&
      `El coste de la referencia es parcial: ${missing(ref.ingredients_without_price, "precio")} a su fecha.`,
    !!r.referenceNutrition?.ingredients_without_nutrition &&
      `La nutrición de la referencia es parcial: ${withoutSheet(r.referenceNutrition.ingredients_without_nutrition)} ficha nutricional.`,
    !!ref &&
      r.referenceSensory.length === 0 &&
      "La referencia no tiene evaluación sensorial.",
    r.referenceSensory.some((s) => s.evaluations === 1) &&
      "Algunos atributos de la referencia tienen una sola evaluación: la diferencia no dice si es mejor o peor.",
  ].filter(Boolean) as string[];
  return (
    <Section n={7} title="Limitaciones">
      {items.length === 0 ? (
        <p className="muted">No se detectan datos incompletos.</p>
      ) : (
        <ul className="list-inside list-disc space-y-1 text-sm">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
    </Section>
  );
}
