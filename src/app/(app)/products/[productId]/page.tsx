import { Link } from "@/shared/ui/link";
import { notFound } from "next/navigation";
import {
  addPrice,
  deleteProduct,
  updateProduct,
  voidPrice,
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
import { PriceForm } from "@/core/products/price-form";
import { productInUse } from "@/core/products/schema";
import { VoidPriceButton } from "@/core/products/void-price-button";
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
import { ArrivalHeading } from "@/shared/ui/arrival-heading";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { isRecorded } from "@/modules/food/experiments/schema";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/ui/cn";
import { ActionForm, DeleteButton, SubmitButton } from "@/shared/ui/form";
import {
  PendingLinkReporter,
  PendingList,
  PendingScope,
  PendingStatus,
} from "@/shared/ui/pending-results";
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
  // A voided price stays in the table but never counts: not as the latest, not in the chart.
  const valid = prices.filter((h) => h.voided_on === null);
  const latest = valid[0];
  const range = priceRangeParam.parse(rango);
  const day = today();
  // The range scopes the chart and the table below it alike.
  const shown = inRange(prices, range, day);
  const series = priceSeries(inRange(valid, range, day));
  const old = oldPrice(latest?.observed_on, day);

  const count = `${shown.length} ${shown.length === 1 ? "precio" : "precios"}`;
  const rangeStatus =
    shown.length > 0
      ? range === "todo"
        ? count
        : `${count} en ${priceRange[range]}`
      : latest
        ? `Ningún precio en este rango. El último es del ${date(latest.observed_on)}.`
        : "Sin precios registrados.";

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

      {/* Side by side on a phone too: stacked, the two tiles pushed «Precios» out of the first screen. */}
      <div className="grid grid-cols-2 gap-4 sm:max-w-xl">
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
        <h2 tabIndex={-1}>Precios</h2>

        {/* A range only changes the URL, so loading.tsx does not show: the same signal as the product list. */}
        <PendingScope>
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
                  <PendingLinkReporter />
                </Link>
              ))}
            </nav>
          )}

          <p className="muted">
            {/* Always in the page, so a screen reader announces the count of each range. */}
            <PendingStatus>{rangeStatus}</PendingStatus>
          </p>

          <PendingList className="space-y-4">
            {hasTrend(series) && (
              <TimeLine
                caption={`Precio del envase en el tiempo${series.length > 1 ? ", por proveedor" : ""} (el último de cada día)`}
                unit="money"
                series={series}
              />
            )}

            {shown.length > 0 && (
              <Table
                head={
                  <>
                    <th>Fecha</th>
                    <th>Precio</th>
                    <th>Por {unitLabel(p.unit)}</th>
                    <th>Proveedor</th>
                    <th>Disponible</th>
                    <th>Notas</th>
                    <th>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </>
                }
              >
                {shown.map((h) => {
                  const voided = h.voided_on !== null;
                  const struck =
                    voided && "line-through text-on-surface-variant";
                  return (
                    <Row key={h.price_id}>
                      <RowTitle className="sm:whitespace-nowrap">
                        {date(h.observed_on)}
                      </RowTitle>
                      <Cell label="Precio">
                        <span className={cn(struck)}>
                          {money(h.price, h.currency ?? undefined)}
                        </span>
                        {voided && (
                          <>
                            {" "}
                            <Badge>Anulado</Badge>
                          </>
                        )}
                      </Cell>
                      <Cell label={`Por ${unitLabel(p.unit)}`}>
                        <span className={cn(struck)}>
                          {money(h.unit_cost, h.currency ?? undefined, 4)}
                        </span>
                      </Cell>
                      <Cell label="Proveedor">{text(h.supplier)}</Cell>
                      <Cell label="Disponible">{stock(h.in_stock)}</Cell>
                      <Cell
                        label="Notas"
                        className="whitespace-pre-line wrap-anywhere"
                      >
                        {/* A voided row with no notes shows only its void line. */}
                        {(!voided || h.notes) && text(h.notes)}
                        {voided && (
                          <span className="block">
                            Anulado el {date(h.voided_on)}: {h.void_reason}
                          </span>
                        )}
                      </Cell>
                      <Cell>
                        {!voided && (
                          <VoidPriceButton
                            action={voidPrice.bind(null, h.price_id)}
                            target={`el precio de ${money(h.price, h.currency ?? undefined)} del ${date(h.observed_on)}`}
                          />
                        )}
                      </Cell>
                    </Row>
                  );
                })}
              </Table>
            )}
          </PendingList>
        </PendingScope>
      </section>

      <section id="anadir-precio" className="card scroll-mt-4">
        <ArrivalHeading anchor="anadir-precio" className="wrap-anywhere">
          Añadir precio a {productLabel(p)}
        </ArrivalHeading>
        <p className="muted">
          Los precios no se editan: cada observación es una fila nueva. Un
          precio equivocado se anula con su motivo y se añade el bueno.
        </p>
        <PriceForm
          action={addPrice.bind(null, p.id)}
          last={
            latest
              ? { price: latest.price, observed_on: latest.observed_on }
              : null
          }
          today={day}
          defaultSupplier={latest?.supplier ?? ""}
          supplierNames={supplierNames}
        />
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
