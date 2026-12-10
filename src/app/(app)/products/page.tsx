import { ArrivalDetails } from "@/shared/ui/arrival-details";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/ui/cn";
import { createProduct } from "@/core/products/actions";
import { captureNotice } from "@/core/products/captures";
import { loadCaptureNotice, loadProducts } from "@/core/products/data";
import FilterForm from "@/core/products/filter-form";
import {
  listProducts,
  priceFilter,
  productFilters,
} from "@/core/products/list";
import { ProductFields } from "@/core/products/product-fields";
import { dash, date, money, text, today, unitLabel } from "@/shared/format";
import { requireUser } from "@/shared/supabase/server";
import {
  PendingLinkReporter,
  PendingList,
  PendingScope,
  PendingStatus,
} from "@/shared/ui/pending-results";
import { ActionForm, SubmitButton } from "@/shared/ui/form";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { Link } from "@/shared/ui/link";
import { Badge } from "@/shared/ui/badge";
import {
  AddIcon,
  CameraIcon,
  CapturesIcon,
  OpenIcon,
  OtherSectionIcon,
} from "@/shared/ui/icons";
import { labelVariants } from "@/shared/ui/label";
import { Fragment } from "react";

export const metadata = { title: "Productos" };

export default async function ProductsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const supabase = await requireUser();
  const params = await searchParams;
  const filters = productFilters.parse(params);
  const { q, filtro, orden } = filters;
  const [{ products, ingredientNames }, waiting] = await Promise.all([
    loadProducts(supabase),
    loadCaptureNotice(supabase),
  ]);
  const notice = captureNotice(waiting, Date.now());
  const { shown, found, counts } = listProducts(products, filters, today());
  const searched = q.trim() !== "";
  const filtered = searched || Boolean(filtro);
  const plural = (n: number) => `${n} ${n === 1 ? "producto" : "productos"}`;
  const applied = [searched && q.trim(), filtro && priceFilter[filtro]]
    .filter(Boolean)
    .map((s) => `«${s}»`)
    .join(" y ");

  const filteredValue = filtered
    ? `${shown.length} de ${plural(products.length)} con ${applied}`
    : plural(products.length);

  const foundValue =
    shown.length === 0
      ? `Ningún producto coincide con ${applied}`
      : filteredValue;

  const status =
    products.length === 0
      ? "Aún no hay productos. Crea el primero con «Nuevo producto»."
      : foundValue;
  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h1>Productos</h1>
          <Link
            href="/products/suppliers"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold no-underline"
          >
            Proveedores
            <OtherSectionIcon />
          </Link>
        </div>
        <p className="muted">
          Consulta y actualiza los precios de tus productos.
        </p>
        {/* Two equal halves on a phone; side by side, at their width, on a wider screen. */}
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Link
            href="/products/capture"
            className={buttonVariants({ variant: "secondary" })}
          >
            <CameraIcon />
            Capturar
          </Link>
          <Link
            href="/products?nuevo=1#nuevo-producto"
            className={buttonVariants()}
          >
            <AddIcon />
            Nuevo producto
          </Link>
        </div>
      </div>

      {notice && (
        <div className="card flex items-center gap-3 p-4">
          <span className="rounded-md bg-warning-container p-2 text-warning m-0">
            <CapturesIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Capturas por revisar</p>
            <p className="text-sm text-on-surface-variant">
              {notice.map((part, i) => (
                <Fragment key={part.text}>
                  {i > 0 && " · "}
                  <span className={cn(part.warning && "text-warning")}>
                    {part.text}
                  </span>
                </Fragment>
              ))}
            </p>
          </div>
          <Link
            href="/products/captures"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold no-underline"
          >
            Revisar<span className="sr-only"> capturas</span>
            <OpenIcon />
          </Link>
        </div>
      )}

      <PendingScope>
        <FilterForm filtro={filtro} orden={orden} found={found} counts={counts}>
          <p className="text-sm font-semibold">
            <PendingStatus>{status}</PendingStatus>
            {filtered && products.length > 0 && (
              <>
                {" · "}
                <Link href="/products">
                  Limpiar
                  <PendingLinkReporter />
                </Link>
              </>
            )}
          </p>
        </FilterForm>

        <PendingList>
          {shown.length > 0 && (
            <>
              {/* A phone gets one card per product, with the price up front; a wider screen, the table. */}
              <ul className="space-y-3 sm:hidden">
                {shown.map((p) => (
                  <li
                    key={p.id}
                    className="card space-y-3 p-4 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out starting:translate-y-1 starting:opacity-0"
                  >
                    <div className="space-y-0.5">
                      <Link
                        href={`/products/${p.id}`}
                        className="font-semibold wrap-anywhere"
                      >
                        {p.label}
                      </Link>
                      <p className="text-sm text-on-surface-variant">
                        Ingrediente:{" "}
                        {p.ingredient ? (
                          <span className="font-semibold text-on-surface">
                            {p.ingredient}
                          </span>
                        ) : (
                          dash
                        )}
                      </p>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 rounded-md bg-surface-container-low p-3">
                      <div>
                        <dt className={labelVariants()}>Último precio</dt>
                        <dd className="text-lg font-semibold tabular-nums">
                          {p.price ? (
                            money(p.price.price, p.price.currency ?? undefined)
                          ) : (
                            <span className="text-warning">Sin precio</span>
                          )}
                        </dd>
                      </div>
                      <div className="text-right">
                        <dt className={labelVariants()}>Coste por unidad</dt>
                        <dd className="font-semibold tabular-nums">
                          {p.price
                            ? `${money(p.price.unit_cost, p.price.currency ?? undefined, 4)} / ${unitLabel(p.unit)}`
                            : dash}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0 space-y-1 text-sm text-on-surface-variant">
                        {p.old && (
                          <Badge tone="warning" className="gap-1.5">
                            <span
                              aria-hidden="true"
                              className="size-1.5 rounded-full bg-current"
                            />
                            Precio de hace +30 días
                          </Badge>
                        )}
                        {/* Date and supplier on their own lines: a long supplier would leave «·» hanging. */}
                        {p.price ? (
                          <p>
                            <span className="block tabular-nums">
                              {date(p.price.observed_on)}
                            </span>
                            {p.price.supplier && (
                              <span className="block font-semibold text-on-surface wrap-anywhere">
                                {p.price.supplier}
                              </span>
                            )}
                          </p>
                        ) : (
                          <p>Sin observaciones de precio</p>
                        )}
                      </div>
                      {/* Straight to the price form: a price is often taken in the shop, on a phone. */}
                      <Link
                        href={`/products/${p.id}#anadir-precio`}
                        className={cn(
                          buttonVariants({ variant: "secondary" }),
                          "shrink-0",
                        )}
                      >
                        <AddIcon />
                        Añadir precio
                        <span className="sr-only"> a {p.label}</span>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="max-sm:hidden">
                <Table
                  head={
                    <>
                      <th>Producto</th>
                      <th>Ingrediente</th>
                      <th>Último precio</th>
                      <th>Coste por unidad</th>
                      <th>
                        <span className="sr-only">Acciones</span>
                      </th>
                    </>
                  }
                >
                  {shown.map((p) => (
                    // A row new to the list (first load, or a filter that brings it in) fades in; one that stays does not move.
                    <Row
                      key={p.id}
                      className="motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out starting:translate-y-1 starting:opacity-0"
                    >
                      <RowTitle>
                        <Link href={`/products/${p.id}`}>{p.label}</Link>
                      </RowTitle>
                      <Cell label="Ingrediente">{text(p.ingredient)}</Cell>
                      <Cell label="Último precio" className="tabular-nums">
                        {p.price ? (
                          <>
                            {money(
                              p.price.price,
                              p.price.currency ?? undefined,
                            )}
                            <span className="block text-xs text-on-surface-variant">
                              <span className={cn(p.old && "text-warning")}>
                                {date(p.price.observed_on)}
                                {p.old && " (+30 días)"}
                              </span>
                              {p.price.supplier && ` · ${p.price.supplier}`}
                            </span>
                          </>
                        ) : (
                          <span className="text-warning">Sin precio</span>
                        )}
                      </Cell>
                      <Cell
                        label="Coste por unidad"
                        className="tabular-nums sm:whitespace-nowrap"
                      >
                        {p.price
                          ? `${money(p.price.unit_cost, p.price.currency ?? undefined, 4)} / ${unitLabel(p.unit)}`
                          : dash}
                      </Cell>
                      <Cell>
                        <Link
                          href={`/products/${p.id}#anadir-precio`}
                          className={buttonVariants({
                            variant: p.price ? "secondary" : "primary",
                          })}
                        >
                          Añadir precio
                          <span className="sr-only"> a {p.label}</span>
                        </Link>
                      </Cell>
                    </Row>
                  ))}
                </Table>
              </div>
            </>
          )}
        </PendingList>
      </PendingScope>

      <ArrivalDetails
        id="nuevo-producto"
        className="card"
        open={params.nuevo === "1"}
      >
        <summary>Nuevo producto</summary>
        <p className="muted">
          Una presentación concreta: 5 oz y 16 oz de la misma marca son dos
          productos.
        </p>
        <ActionForm action={createProduct} className="form-grid" warnUnsaved>
          <ProductFields ingredientNames={ingredientNames} />
          <div>
            <SubmitButton>Crear producto</SubmitButton>
          </div>
        </ActionForm>
      </ArrivalDetails>
    </>
  );
}
