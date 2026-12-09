import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import { notFound } from "next/navigation";
import { date, label, num, productLabel, unitLabel } from "@/shared/format";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import {
  ActionForm,
  DeleteButton,
  Field,
  Input,
  Select,
  SubmitButton,
  Textarea,
} from "@/shared/ui/form";
import { LockIcon, NewVersionIcon, SaveIcon } from "@/shared/ui/icons";
import { Label, labelVariants } from "@/shared/ui/label";
import { cn } from "@/shared/ui/cn";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import {
  experimentStatus,
  isRecorded,
} from "@/modules/food/experiments/schema";
import {
  addIngredient,
  createVersion,
  deleteFormulation,
  removeIngredient,
  updateFormulation,
  updateIngredient,
} from "@/modules/food/formulations/actions";
import {
  loadFormulation,
  loadFormulationTitle,
} from "@/modules/food/formulations/data";
import { FormulationFields } from "@/modules/food/formulations/formulation-fields";
import { CostCell } from "@/modules/food/formulations/formulations-section";
import { formulationStatus } from "@/modules/food/formulations/schema";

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

// The tab names the recipe, so several can be told apart.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string; formulationId: string }>;
}) {
  const { projectId, formulationId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(formulationId)) return { title: "Receta" };
  const f = await loadFormulationTitle(supabase, projectId, formulationId);
  return {
    title: f
      ? `${f.code} v${f.version}${f.name ? ` · ${f.name}` : ""} · Receta`
      : "Receta",
  };
}

const newVersionHint =
  "Copia esta receta, con sus ingredientes, como una versión nueva en borrador. Esta versión no cambia.";

// A field's own label on a phone card; hidden on wider screens, where the column header names it.
const rowLabel = "min-w-20 shrink-0 sm:sr-only";

export default async function FormulationPage({
  params,
}: {
  params: Promise<{ projectId: string; formulationId: string }>;
}) {
  const { projectId, formulationId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId) || !isId(formulationId)) notFound();
  const data = await loadFormulation(supabase, projectId, formulationId);
  if (!data) notFound();
  const {
    formulation: f,
    projectKey,
    ingredients,
    cost: c,
    nutrition: n,
    runs,
    versions: allVersions,
    products,
  } = data;
  // Same rule as the database trigger: completed or failed runs freeze the composition.
  const frozen = runs.some((e) => isRecorded(e.status));

  return (
    <>
      <Breadcrumb
        trail={[
          { href: "/", label: "Proyectos" },
          {
            href: `/projects/${projectId}#recetas`,
            label: projectKey,
            ariaLabel: `${projectKey}, sección Recetas del proyecto`,
          },
        ]}
      >
        {f.code} v{f.version}
      </Breadcrumb>
      <h1 className="wrap-anywhere">
        {f.code} v{f.version} {f.name ? `· ${f.name}` : null}{" "}
        <Badge status={f.status} className="align-middle">
          {label(formulationStatus, f.status)}
        </Badge>
      </h1>
      {allVersions.length > 1 && (
        <p className="muted">
          Versiones:{" "}
          {allVersions.map((v, i) => (
            <span key={v.id}>
              {i > 0 && " · "}
              {v.id === f.id ? (
                <strong>v{v.version}</strong>
              ) : (
                <Link href={`/projects/${projectId}/formulations/${v.id}`}>
                  v{v.version}
                </Link>
              )}
            </span>
          ))}
        </p>
      )}

      <section className="card">
        <h2 tabIndex={-1}>Ingredientes</h2>
        {frozen && (
          <div className="notice flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-start gap-2">
              <LockIcon className="mt-0.5 text-primary" />
              <span>
                Tiene experimentos realizados: cantidades y productos
                congelados. Las notas siguen editables.
              </span>
            </p>
            <ActionForm action={createVersion.bind(null, f.id, projectId)}>
              <SubmitButton variant="secondary">
                <NewVersionIcon />
                Crear versión nueva
              </SubmitButton>
            </ActionForm>
            <p className="muted basis-full">{newVersionHint}</p>
          </div>
        )}
        {ingredients.length === 0 ? (
          <p className="muted">
            Aún no hay ingredientes. Añade el primero con «Añadir ingrediente».
          </p>
        ) : (
          <Table
            head={
              <>
                <th>Producto</th>
                <th className="w-32">Cantidad</th>
                <th>Notas</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </>
            }
          >
            {ingredients.map((i) => {
              const name = i.products ? productLabel(i.products) : "";
              const unit = unitLabel(i.products?.unit);
              return (
                <Row key={i.id}>
                  <RowTitle>{name}</RowTitle>
                  {/* One form per ingredient across the columns. On a phone the card has no column
                    headers, so each field shows its own label; on wider screens the header names them. */}
                  <Cell colSpan={3}>
                    <ActionForm
                      action={updateIngredient.bind(null, i.id)}
                      warnUnsaved
                      className="grid gap-2 sm:flex sm:flex-wrap sm:items-start"
                    >
                      <div className="flex min-h-11 items-center gap-2 sm:w-32 sm:shrink-0">
                        {frozen ? (
                          <>
                            <Label className={rowLabel}>Cantidad</Label>
                            {/* Sent unchanged: the database keeps a frozen quantity as it is. */}
                            <input
                              type="hidden"
                              name="quantity"
                              value={i.quantity}
                            />
                            <span className="whitespace-nowrap tabular-nums">
                              {num(i.quantity)} {unit}
                            </span>
                            {/* On a wide screen the notice above says it; on a phone card the word stays. */}
                            <LockIcon className="text-on-surface-variant" />
                            <span className="text-xs text-on-surface-variant sm:sr-only">
                              congelada
                            </span>
                          </>
                        ) : (
                          <Field
                            label={
                              <>
                                Cantidad
                                <span className="sr-only"> de {name}</span>
                              </>
                            }
                            name="quantity"
                            positive
                            className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 sm:grid-cols-[1fr_auto] [&>small]:col-span-full"
                            labelClassName={cn(labelVariants(), rowLabel)}
                          >
                            <Input
                              name="quantity"
                              type="number"
                              step="any"
                              required
                              defaultValue={i.quantity}
                            />
                            <span className="muted">{unit}</span>
                          </Field>
                        )}
                      </div>
                      <Field
                        label={
                          <>
                            Notas<span className="sr-only"> de {name}</span>
                          </>
                        }
                        name="notes"
                        className="sm:min-w-40 sm:flex-1"
                        labelClassName={cn(labelVariants(), rowLabel)}
                      >
                        <Textarea
                          name="notes"
                          rows={2}
                          placeholder="Marca, medición, sustituciones…"
                          defaultValue={i.notes ?? ""}
                        />
                      </Field>
                      <SubmitButton
                        variant="secondary"
                        className="justify-self-start"
                      >
                        <SaveIcon />
                        {frozen ? "Guardar notas" : "Guardar"}
                        <span className="sr-only"> de {name}</span>
                      </SubmitButton>
                    </ActionForm>
                    {!frozen && (
                      <DeleteButton
                        action={removeIngredient.bind(null, i.id)}
                        confirm={`¿Quitar ${name} de la receta?`}
                        target={name}
                        className="mt-2"
                      >
                        Quitar
                      </DeleteButton>
                    )}
                  </Cell>
                </Row>
              );
            })}
          </Table>
        )}
        {!frozen && (
          <ActionForm
            action={addIngredient.bind(null, f.id)}
            warnUnsaved
            className="form-grid"
            resetOnSuccess
          >
            <Field label="Producto" name="product_id">
              <Select name="product_id" required defaultValue="">
                <option value="" disabled>
                  Elige un producto
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {productLabel(p)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Cantidad"
              name="quantity"
              positive
              hint="En la unidad del producto (g, ml o ud.)."
            >
              <Input name="quantity" type="number" step="any" required />
            </Field>
            <Field label="Notas" name="notes" wide>
              <Textarea name="notes" rows={1} />
            </Field>
            <div>
              <SubmitButton>Añadir ingrediente</SubmitButton>
            </div>
          </ActionForm>
        )}
      </section>

      <section className="card">
        <h2>Coste y nutrición</h2>
        <p>
          Lote a precios actuales:{" "}
          <CostCell
            value={c?.total_cost ?? null}
            missing={c?.ingredients_without_price ?? null}
          />
          {c?.cost_per_serving != null && (f.servings ?? 0) > 1 && (
            <>
              {" "}
              · por ración:{" "}
              <CostCell
                value={c.cost_per_serving}
                missing={c.ingredients_without_price}
              />
            </>
          )}
        </p>
        <p className="muted">
          {f.servings
            ? `${num(f.servings)} ${f.servings === 1 ? "ración" : "raciones"}`
            : "Raciones sin indicar: nutrición del lote completo"}
          {f.serving_size &&
            ` de ${num(f.serving_size)} ${unitLabel(f.serving_unit)}`}
        </p>
        <h3>
          {f.servings ? "Nutrición por ración" : "Nutrición del lote completo"}
        </h3>
        {!n && (
          <p className="muted">Sin datos nutricionales para esta receta.</p>
        )}
        {n && (
          <>
            {nutrients.some(([key]) => n[key] == null) && (
              <p className="muted">
                «—»: algún ingrediente no tiene ese dato en su ficha (o no tiene
                ficha), así que no se suma.
              </p>
            )}
            <table>
              <tbody>
                {nutrients.map(([key, name, unit]) => (
                  <tr key={key}>
                    <th>{name}</th>
                    <td>
                      {num(n[key], 1)} {n[key] != null && unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!!n.ingredients_without_nutrition && (
              <p className="warning">
                {n.ingredients_without_nutrition === 1
                  ? "1 ingrediente no tiene ficha nutricional"
                  : `${n.ingredients_without_nutrition} ingredientes no tienen ficha nutricional`}
                : los totales afectados quedan vacíos.
              </p>
            )}
          </>
        )}
      </section>

      <section className="card">
        <h2>Experimentos con esta versión</h2>
        {runs.length === 0 ? (
          <p className="muted">
            Aún no hay experimentos con esta versión. Se crean en{" "}
            <Link href={`/projects/${projectId}#experimentos`}>
              Experimentos del proyecto
            </Link>
            .
          </p>
        ) : (
          <ul className="list-inside list-disc text-sm">
            {runs.map((e) => (
              <li key={e.id}>
                <Link href={`/projects/${projectId}/experiments/${e.id}`}>
                  <span className="whitespace-nowrap">
                    {date(e.performed_on, "Sin fecha")}
                  </span>{" "}
                  · {label(experimentStatus, e.status)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="card">
        <summary>Editar receta</summary>
        <ActionForm
          action={updateFormulation.bind(null, f.id)}
          warnUnsaved
          className="form-grid"
        >
          <FormulationFields formulation={f} />
          <div>
            <SubmitButton>Guardar</SubmitButton>
          </div>
        </ActionForm>
        {!frozen && (
          <ActionForm action={createVersion.bind(null, f.id, projectId)}>
            <SubmitButton variant="secondary">
              <NewVersionIcon />
              Crear versión nueva
            </SubmitButton>
            <p className="muted">{newVersionHint}</p>
          </ActionForm>
        )}
        {/* The database blocks it too: a recipe with experiments keeps its history. */}
        {runs.length === 0 ? (
          <DeleteButton
            action={deleteFormulation.bind(null, f.id, projectId)}
            className="danger-zone"
            confirm="¿Borrar esta versión de la receta?"
            consequence="También se borran sus ingredientes y sus notas."
          >
            Borrar versión
          </DeleteButton>
        ) : (
          <p className="danger-zone muted">
            Esta versión tiene experimentos: para borrarla, borra antes sus
            experimentos.
          </p>
        )}
      </details>
    </>
  );
}
