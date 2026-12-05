import { cx } from "class-variance-authority";
import Link from "next/link";
import { badgeClass } from "@/shared/ui/badge";
import { notFound } from "next/navigation";
import { date, label, num, productLabel, unitLabel } from "@/shared/format";
import { must, requireUser } from "@/shared/supabase/server";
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
import { labelClass } from "@/shared/ui/label";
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

export const metadata = { title: "Receta" };

// A field's own label on a phone card; hidden on wider screens, where the column header names it.
const rowLabel = cx(labelClass, "min-w-20 shrink-0 sm:sr-only");

export default async function FormulationPage({
  params,
}: {
  params: Promise<{ projectId: string; formulationId: string }>;
}) {
  const { projectId, formulationId } = await params;
  const supabase = await requireUser();
  const f = must(
    await supabase
      .from("formulations")
      .select("*")
      .eq("id", formulationId)
      .eq("project_id", projectId)
      .maybeSingle(),
  );
  if (!f) notFound();

  const [
    projectRes,
    ingredients,
    cost,
    nutrition,
    experiments,
    versions,
    products,
  ] = await Promise.all([
    supabase
      .from("research_projects")
      .select("key")
      .eq("id", projectId)
      .maybeSingle(),
    supabase
      .from("formulation_ingredients")
      .select("id, quantity, notes, products(brand, name, package_size, unit)")
      .eq("formulation_id", f.id)
      // Rows imported in one transaction share created_at; id keeps the order stable between reloads.
      .order("created_at")
      .order("id"),
    supabase
      .from("v_formulation_cost")
      .select("*")
      .eq("formulation_id", f.id)
      .maybeSingle(),
    supabase
      .from("v_formulation_nutrition")
      .select("*")
      .eq("formulation_id", f.id)
      .maybeSingle(),
    supabase
      .from("experiments")
      .select("id, status, performed_on")
      .eq("formulation_id", f.id)
      .order("performed_on"),
    supabase
      .from("formulations")
      .select("id, version")
      .eq("project_id", projectId)
      .eq("code", f.code)
      .order("version"),
    supabase
      .from("products")
      .select("id, brand, name, package_size, unit")
      .order("brand")
      .order("name"),
  ]);
  const project = must(projectRes);
  if (!project) notFound();
  const runs = must(experiments);
  const allVersions = must(versions);
  // Same rule as the database trigger: completed or failed runs freeze the composition.
  const frozen = runs.some((e) => isRecorded(e.status));
  const c = must(cost);
  const n = must(nutrition);

  return (
    <>
      <Breadcrumb
        trail={[
          { href: "/", label: "Proyectos" },
          {
            href: `/projects/${projectId}#recetas`,
            label: project.key,
            ariaLabel: `${project.key}, sección Recetas del proyecto`,
          },
        ]}
      >
        {f.code} v{f.version}
      </Breadcrumb>
      <h1>
        {f.code} v{f.version} {f.name ? `· ${f.name}` : null}{" "}
        <span className={cx(badgeClass(f.status), "align-middle")}>
          {label(formulationStatus, f.status)}
        </span>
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
        <h2>Ingredientes</h2>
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
              <SubmitButton className="btn btn-secondary">
                <NewVersionIcon />
                Crear versión nueva
              </SubmitButton>
            </ActionForm>
          </div>
        )}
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
          {must(ingredients).map((i) => {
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
                    className="grid gap-2 sm:flex sm:flex-wrap sm:items-start"
                  >
                    <div className="flex min-h-11 items-center gap-2 sm:w-32 sm:shrink-0">
                      {frozen ? (
                        <>
                          <span className={rowLabel}>Cantidad</span>
                          {/* Sent unchanged: the database keeps a frozen quantity as it is. */}
                          <input
                            type="hidden"
                            name="quantity"
                            value={i.quantity}
                          />
                          <span className="tabular-nums">
                            {num(i.quantity)} {unit}
                          </span>
                          <LockIcon className="text-on-surface-variant" />
                          <span className="text-xs text-on-surface-variant">
                            congelada
                          </span>
                        </>
                      ) : (
                        <>
                          <label
                            htmlFor={`quantity-${i.id}`}
                            className={rowLabel}
                          >
                            Cantidad<span className="sr-only"> de {name}</span>
                          </label>
                          <input
                            id={`quantity-${i.id}`}
                            name="quantity"
                            type="number"
                            step="any"
                            min="0"
                            required
                            defaultValue={i.quantity}
                          />
                          <span className="muted">{unit}</span>
                        </>
                      )}
                    </div>
                    <div className="grid gap-1 sm:min-w-40 sm:flex-1">
                      <label htmlFor={`notes-${i.id}`} className={rowLabel}>
                        Notas<span className="sr-only"> de {name}</span>
                      </label>
                      <textarea
                        id={`notes-${i.id}`}
                        name="notes"
                        rows={2}
                        placeholder="Marca, medición, sustituciones…"
                        defaultValue={i.notes ?? ""}
                      />
                    </div>
                    <SubmitButton className="btn btn-secondary justify-self-start">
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
        {!frozen && (
          <ActionForm
            action={addIngredient.bind(null, f.id)}
            className="form-grid"
            resetOnSuccess
          >
            <Field label="Producto" name="product_id">
              <Select name="product_id" required defaultValue="">
                <option value="" disabled>
                  Elige un producto
                </option>
                {must(products).map((p) => (
                  <option key={p.id} value={p.id}>
                    {productLabel(p)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Cantidad"
              name="quantity"
              hint="En la unidad del producto (g, ml o ud.)."
            >
              <Input
                name="quantity"
                type="number"
                step="any"
                min="0"
                required
              />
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
          {c?.cost_per_serving != null && (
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
        {n && (
          <>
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
          <p className="muted">Ninguno.</p>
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
          className="form-grid"
        >
          <FormulationFields formulation={f} />
          <div>
            <SubmitButton>Guardar</SubmitButton>
          </div>
        </ActionForm>
        {!frozen && (
          <ActionForm action={createVersion.bind(null, f.id, projectId)}>
            <SubmitButton className="btn btn-secondary">
              <NewVersionIcon />
              Crear versión nueva
            </SubmitButton>
          </ActionForm>
        )}
        {/* The database blocks it too: a recipe with experiments keeps its history. */}
        {runs.length === 0 ? (
          <DeleteButton
            action={deleteFormulation.bind(null, f.id, projectId)}
            className="danger-zone"
            confirm="¿Borrar esta versión de la receta? También se borran sus ingredientes y sus notas."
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
