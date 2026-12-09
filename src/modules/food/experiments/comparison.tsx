import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import { GroupedBars } from "@/shared/charts/grouped-bars";
import { maxSeries } from "@/shared/charts/palette";
import type { Tables } from "@/shared/database/database.types";
import {
  date,
  label,
  missing,
  money,
  num,
  productLabel,
  unitLabel,
} from "@/shared/format";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import type { ComparisonDetails } from "./data";
import { compositionMatrix, type Line } from "./report/compare";
import { experimentStatus } from "./schema";
import {
  attributeLabel,
  byAttribute,
  scaleName,
  scaleNote,
  scaleOf,
  scaleRange,
  scoreText,
} from "./sensory";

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

/** Side-by-side view of the selected runs of a project, in the order given. */
export function Comparison({
  projectId,
  runs,
  details: { sensory, lines, nutrition },
}: {
  projectId: string;
  runs: Tables<"v_experiment_summary">[];
  details: ComparisonDetails;
}) {
  const ids = runs.map((r) => r.experiment_id);

  const key = (id: string) => `e${ids.indexOf(id)}`;
  const runName = (r: (typeof runs)[number]) =>
    `${r.code} v${r.version} · ${date(r.performed_on, "sin fecha")}`;
  // A column header in two fixed lines, so a narrow column never leaves «F01 v1 ·» hanging.
  const runHead = (r: (typeof runs)[number]) => (
    <th key={r.experiment_id}>
      <span className="block">
        {r.code} v{r.version}
      </span>
      <span className="block font-normal">
        {date(r.performed_on, "sin fecha")}
      </span>
    </th>
  );
  const nutrientOf = (
    r: (typeof runs)[number],
    k: (typeof nutrients)[number][0],
  ) =>
    nutrition.find((n) => n.formulation_id === r.formulation_id)?.[k] ?? null;
  const stat = (id: string, attribute: string) =>
    sensory.find((s) => s.experiment_id === id && s.attribute === attribute);

  const attributes = [...new Set(sensory.map((s) => s.attribute))].sort(
    byAttribute,
  );
  const charted = runs.slice(0, maxSeries);
  // One chart and table per scale: means of different scales never share an axis. The database
  // ties each attribute to one scale, so the attribute says which.
  const byScale = (["hedonic", "jar"] as const)
    .map((scale) => ({
      scale,
      attributes: attributes.filter((a) => scaleOf(a) === scale),
    }))
    .filter((g) => g.attributes.length > 0);

  const toLine = (l: (typeof lines)[number]): Line => ({
    productId: l.product_id,
    label: l.products ? productLabel(l.products) : l.product_id,
    unit: l.products?.unit ?? "",
    quantity: l.quantity,
  });
  const matrix = compositionMatrix(
    runs.map((r) => ({
      key: key(r.experiment_id),
      lines: lines
        .filter((l) => l.formulation_id === r.formulation_id)
        .map(toLine),
    })),
  );

  return (
    <div className="space-y-6">
      <section className="card" aria-labelledby="cmp-summary">
        <h2 id="cmp-summary">Cifras clave</h2>
        <Table
          head={
            <>
              <th>Experimento</th>
              <th>Estado</th>
              <th>Nota global, de 1 a 9 (n: cuántos evaluaron)</th>
              <th>Coste por ración (precios de su fecha)</th>
            </>
          }
          className="tabular-nums"
        >
          {runs.map((r) => {
            const overall = stat(r.experiment_id, "overall");
            return (
              <Row key={r.experiment_id}>
                <RowTitle>
                  <Link
                    href={`/projects/${projectId}/experiments/${r.experiment_id}`}
                  >
                    {runName(r)}
                  </Link>
                </RowTitle>
                <Cell label="Estado">
                  <Badge status={r.status}>
                    {label(experimentStatus, r.status)}
                  </Badge>
                </Cell>
                <Cell label="Nota global">
                  {overall
                    ? `${num(overall.avg_score, 1)} (n=${overall.evaluations}${(overall.evaluations ?? 0) >= 2 ? `, desv. ${num(overall.stddev_score, 2)}` : ""})`
                    : "—"}
                </Cell>
                <Cell label="Coste por ración">
                  {money(r.cost_per_serving)}
                  {!!r.ingredients_without_price && (
                    <span className="warning">
                      {" "}
                      · {missing(r.ingredients_without_price, "precio")}
                    </span>
                  )}
                </Cell>
              </Row>
            );
          })}
        </Table>
      </section>

      <section className="card" aria-labelledby="cmp-sensory">
        <h2 id="cmp-sensory">Evaluación sensorial</h2>
        {attributes.length === 0 ? (
          <p className="muted">
            Ninguno de estos experimentos tiene evaluaciones todavía. Se
            registran en el informe de cada uno: abre su enlace en «Cifras
            clave».
          </p>
        ) : (
          <>
            {runs.length > maxSeries && (
              <p role="status" className="warning">
                Las gráficas muestran los {maxSeries} primeros experimentos; las
                tablas, los {runs.length}.
              </p>
            )}
            {byScale.map(({ scale, attributes: scaleAttributes }) => {
              const { min, max, center } = scaleRange[scale];
              return (
                <div key={scale} className="space-y-2">
                  <h3>{scaleName[scale]}</h3>
                  <p className="muted">{scaleNote[scale]}</p>
                  <GroupedBars
                    caption={`Media por atributo. Las barras salen de ${
                      scale === "jar"
                        ? "«justo» (0): a la izquierda, le falta; a la derecha, se pasa"
                        : "5, ni me gusta ni me disgusta"
                    }.`}
                    domain={[min, max]}
                    origin={center}
                    originLabel={scale === "jar" ? "Justo" : undefined}
                    signed={scale === "jar"}
                    rows={scaleAttributes.map((a) => ({
                      label: attributeLabel(a),
                      ...Object.fromEntries(
                        charted.map((r) => [
                          key(r.experiment_id),
                          stat(r.experiment_id, a)?.avg_score ?? null,
                        ]),
                      ),
                    }))}
                    series={charted.map((r) => ({
                      key: key(r.experiment_id),
                      label: runName(r),
                    }))}
                  />
                  <Table
                    head={
                      <>
                        <th>Atributo</th>
                        {runs.map(runHead)}
                      </>
                    }
                    className="tabular-nums"
                  >
                    {scaleAttributes.map((a) => (
                      <Row key={a}>
                        <RowTitle>{attributeLabel(a)}</RowTitle>
                        {runs.map((r) => {
                          const s = stat(r.experiment_id, a);
                          return (
                            <Cell label={runName(r)} key={r.experiment_id}>
                              {s
                                ? `${scoreText(scale, s.avg_score)} (n=${s.evaluations})`
                                : "—"}
                              {/* A JAR mean of 0 can hide answers on both sides: the counts show them. */}
                              {s && scale === "jar" && (
                                <span className="block text-on-surface-variant">
                                  le falta {s.too_little ?? "—"} · justo{" "}
                                  {s.just_right ?? "—"} · se pasa{" "}
                                  {s.too_much ?? "—"}
                                </span>
                              )}
                            </Cell>
                          );
                        })}
                      </Row>
                    ))}
                  </Table>
                </div>
              );
            })}
          </>
        )}
      </section>

      <section className="card" aria-labelledby="cmp-composition">
        <h2 id="cmp-composition">Composición</h2>
        <p className="muted">
          Cantidades por lote, la receta entera. Las filas marcadas «Cambia» son
          las que difieren entre los experimentos.
        </p>
        <Table
          head={
            <>
              <th>Producto</th>
              {runs.map(runHead)}
            </>
          }
          className="tabular-nums"
        >
          {matrix.map((row) => {
            const values = runs.map(
              (r) => row.quantities[key(r.experiment_id)],
            );
            const differs = new Set(values).size > 1;
            return (
              <Row
                key={row.productId}
                className={differs ? "font-semibold" : undefined}
              >
                <RowTitle>
                  {row.label}
                  {differs && (
                    <Badge tone="warning" className="ml-2 font-normal">
                      Cambia
                    </Badge>
                  )}
                </RowTitle>
                {runs.map((r, i) => {
                  const v = values[i];
                  return (
                    <Cell label={runName(r)} key={r.experiment_id}>
                      {/* Not in that recipe: known, so not the «—» of an unknown value. */}
                      {v == null
                        ? "No lleva"
                        : `${num(v)} ${unitLabel(row.unit)}`}
                    </Cell>
                  );
                })}
              </Row>
            );
          })}
        </Table>
      </section>

      <section className="card" aria-labelledby="cmp-nutrition">
        <h2 id="cmp-nutrition">Nutrición</h2>
        {/* Each recipe gives it per serving, or for the whole batch when it has no servings. */}
        <p className="muted">
          Por ración; si una receta no indica raciones, del lote completo.
        </p>
        {nutrients.some(([k]) =>
          runs.some((r) => nutrientOf(r, k) == null),
        ) && (
          <p className="muted">
            «—»: algún ingrediente no tiene ese dato en su ficha (o no tiene
            ficha), así que no se suma.
          </p>
        )}
        <Table
          head={
            <>
              <th>
                <span className="sr-only">Nutriente</span>
              </th>
              {runs.map(runHead)}
            </>
          }
          className="tabular-nums"
        >
          {nutrients.map(([k, name, unit]) => (
            <Row key={k}>
              <RowTitle as="th">{name}</RowTitle>
              {runs.map((r) => {
                const v = nutrientOf(r, k);
                return (
                  <Cell label={runName(r)} key={r.experiment_id}>
                    {num(v, 1)} {v != null && unit}
                  </Cell>
                );
              })}
            </Row>
          ))}
          {/* A nutrient left blank means an ingredient lacks it: this row says how many. */}
          <Row>
            <RowTitle as="th">Ingredientes sin ficha</RowTitle>
            {runs.map((r) => (
              <Cell label={runName(r)} key={r.experiment_id}>
                {num(
                  nutrition.find((n) => n.formulation_id === r.formulation_id)
                    ?.ingredients_without_nutrition,
                  0,
                )}
              </Cell>
            ))}
          </Row>
        </Table>
      </section>
    </div>
  );
}
