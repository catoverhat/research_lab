import { Link } from "@/shared/ui/link";
import { notFound } from "next/navigation";
import {
  addPrice,
  deleteProduct,
  updateProduct,
} from "@/core/products/actions";
import { loadProduct } from "@/core/products/data";
import { oldPrice } from "@/core/products/list";
import { ProductFields } from "@/core/products/product-fields";
import {
  hasTrend,
  inRange,
  priceRange,
  priceRangeParam,
  priceSeries,
} from "@/core/products/price-series";
import { TimeLine } from "@/shared/charts/time-line";
import { productInUse } from "@/core/products/schema";
import {
  dash,
  date,
  money,
  productLabel,
  text,
  today,
  unitLabel,
} from "@/shared/format";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { isRecorded } from "@/modules/food/experiments/schema";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/ui/cn";
import {
  ActionForm,
  DeleteButton,
  Field,
  Input,
  Select,
  SubmitButton,
  Textarea,
} from "@/shared/ui/form";
import { StatTile } from "@/shared/ui/stat-tile";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";

export const metadata = { title: "Producto" };

const stock = (value: boolean | null) =>
  value == null ? dash : value ? "Sí" : "No";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ rango?: string | string[] }>;
}) {
  const [{ productId }, { rango }] = await Promise.all([params, searchParams]);
  const supabase = await requireUser();
  if (!isId(productId)) notFound();
  const data = await loadProduct(supabase, productId);
  if (!data) notFound();
  const { product: p, prices, ingredientNames, supplierNames } = data;
  // The same rule as the recipe page: a recorded run freezes the composition.
  const recipes = data.recipes.map((r) => ({
    ...r,
    frozen: r.experiments.some((e) => isRecorded(e.status)),
  }));
  const frozenCount = recipes.filter((r) => r.frozen).length;
  const latest = prices[0];
  const range = priceRangeParam.parse(rango);
  const day = today();
  // The range scopes the chart and the table below it alike.
  const shown = inRange(prices, range, day);
  const series = priceSeries(shown);
  const old = oldPrice(latest?.observed_on, day);

  const latestPrice = latest ? (
    money(latest.price, latest.currency ?? undefined)
  ) : (
    <span className="text-warning">Sin precio</span>
  );

  return (
    <>
      <Breadcrumb trail={[{ href: "/products", label: "Productos" }]}>
        {productLabel(p)}
      </Breadcrumb>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="wrap-anywhere">{productLabel(p)}</h1>
        <a href="#anadir-precio" className={buttonVariants()}>
          Añadir precio ahora
        </a>
      </div>

      <div className="grid gap-4 sm:max-w-xl sm:grid-cols-2">
        <StatTile
          label="Último precio"
          value={latestPrice}
          detail={
            latest && (
              <>
                <span className={cn(old && "text-warning")}>
                  {date(latest.observed_on)}
                  {old && " (+30 días)"}
                </span>
                {latest.supplier && ` · ${latest.supplier}`}
              </>
            )
          }
        />
        <StatTile
          label={`Coste por ${unitLabel(p.unit)}`}
          value={money(latest?.unit_cost, latest?.currency ?? undefined, 4)}
        />
      </div>

      <section className="card">
        <h2>Precios</h2>

        {prices.length > 0 && (
          <nav
            aria-label="Rango de fechas"
            className="grid grid-cols-5 gap-1 sm:flex sm:gap-2"
          >
            {Object.entries(priceRange).map(([key, label]) => (
              <Link
                key={key}
                href={
                  key === "todo"
                    ? `/products/${p.id}`
                    : `/products/${p.id}?rango=${key}`
                }
                replace
                scroll={false}
                aria-current={key === range ? "true" : undefined}
                className={cn(
                  buttonVariants({
                    variant: key === range ? "primary" : "secondary",
                  }),
                  "px-1 text-xs sm:px-3 sm:text-sm",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}

        {hasTrend(series) && (
          <TimeLine
            caption={`Precio del envase en el tiempo${series.length > 1 ? ", por proveedor" : ""} (el último de cada día)`}
            unit="money"
            series={series}
          />
        )}

        {shown.length === 0 ? (
          <p className="muted">
            {latest
              ? `Ningún precio en este rango. El último es del ${date(latest.observed_on)}.`
              : "Sin precios registrados."}
          </p>
        ) : (
          <Table
            head={
              <>
                <th>Fecha</th>
                <th>Precio</th>
                <th>Por {unitLabel(p.unit)}</th>
                <th>Proveedor</th>
                <th>Disponible</th>
                <th>Notas</th>
              </>
            }
          >
            {shown.map((h) => (
              <Row key={h.price_id}>
                <RowTitle className="sm:whitespace-nowrap">
                  {date(h.observed_on)}
                </RowTitle>
                <Cell label="Precio">
                  {money(h.price, h.currency ?? undefined)}
                </Cell>
                <Cell label={`Por ${unitLabel(p.unit)}`}>
                  {money(h.unit_cost, h.currency ?? undefined, 4)}
                </Cell>
                <Cell label="Proveedor">{text(h.supplier)}</Cell>
                <Cell label="Disponible">{stock(h.in_stock)}</Cell>
                <Cell label="Notas" className="whitespace-pre-line">
                  {text(h.notes)}
                </Cell>
              </Row>
            ))}
          </Table>
        )}
      </section>

      <section id="anadir-precio" className="card scroll-mt-4">
        <h2 className="wrap-anywhere">Añadir precio a {productLabel(p)}</h2>
        <p className="muted">
          Los precios no se editan: cada observación es una fila nueva.
        </p>
        <ActionForm
          action={addPrice.bind(null, p.id)}
          warnUnsaved
          className="form-grid"
          resetOnSuccess
        >
          <Field label="Precio (RD$)" name="price">
            <Input name="price" type="number" step="0.01" min="0" required />
          </Field>
          <Field label="Fecha" name="observed_on">
            <Input
              name="observed_on"
              type="date"
              required
              defaultValue={today()}
            />
          </Field>
          <Field label="Proveedor" name="supplier">
            <Input
              name="supplier"
              list="supplier-names"
              autoComplete="off"
              defaultValue={latest?.supplier ?? ""}
            />
          </Field>
          <datalist id="supplier-names">
            {supplierNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <Field label="Disponible" name="in_stock">
            <Select name="in_stock" defaultValue="">
              <option value="">No consta</option>
              <option value="true">Sí</option>
              <option value="false">No</option>
            </Select>
          </Field>

          <Field
            label="Notas"
            name="notes"
            wide
            hint="Por ejemplo: Precio especial RD$ 200 (habitual arriba)."
          >
            <Textarea name="notes" rows={2} />
          </Field>
          <div>
            <SubmitButton>Añadir precio</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <details className="card">
        <summary>Editar producto</summary>
        <ActionForm
          action={updateProduct.bind(null, p.id)}
          warnUnsaved
          className="form-grid"
        >
          <ProductFields
            product={p}
            ingredient={p.ingredients?.name}
            ingredientNames={ingredientNames}
            locked={productInUse(p)}
          />
          <div>
            <SubmitButton>Guardar</SubmitButton>
          </div>
        </ActionForm>
        {/* The database blocks it too: a product in a recipe stays until it leaves every recipe. */}
        {recipes.length === 0 ? (
          <DeleteButton
            action={deleteProduct.bind(null, p.id)}
            className="danger-zone"
            confirm="¿Borrar este producto?"
            consequence="También se borran su historial de precios y su ficha nutricional."
          >
            Borrar producto
          </DeleteButton>
        ) : (
          <div className="danger-zone space-y-2">
            <p className="muted">
              No se puede borrar: está en {recipes.length}{" "}
              {recipes.length === 1 ? "receta" : "recetas"}.{" "}
              {frozenCount === 0
                ? `Quítalo de ${recipes.length === 1 ? "ella" : "ellas"} antes.`
                : `Una receta con experimentos realizados o fallidos ya no cambia: el producto se queda en ${frozenCount === 1 ? "ella" : "ellas"}.${frozenCount < recipes.length ? " Quítalo antes de las demás." : ""}`}
            </p>
            <ul className="list-inside list-disc text-sm">
              {recipes.map((r) => (
                <li key={r.id}>
                  <Link href={`/projects/${r.project_id}/formulations/${r.id}`}>
                    {r.code} v{r.version}
                  </Link>
                  {r.frozen && (
                    <>
                      {" "}
                      <Badge>Congelada</Badge>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </details>
    </>
  );
}
