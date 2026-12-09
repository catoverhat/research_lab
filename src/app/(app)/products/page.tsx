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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Productos</h1>
        {/* Phone: equal halves and the primary across, in reading order; a narrow phone wraps the text instead of overflowing. */}
        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <Link
            href="/products/suppliers"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "text-center max-sm:whitespace-normal",
            )}
          >
            Proveedores
          </Link>
          <Link
            href="/products/capture"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "text-center max-sm:whitespace-normal",
            )}
          >
            Capturar con fotos
          </Link>
          <Link
            href="/products?nuevo=1#nuevo-producto"
            className={cn(buttonVariants(), "col-span-2")}
          >
            Nuevo producto
          </Link>
        </div>
      </div>

      {notice && (
        <p className="notice">
          {notice} · <Link href="/products/captures">Ver capturas</Link>
        </p>
      )}

      <PendingScope>
        <FilterForm
          filtro={filtro}
          orden={orden}
          found={found}
          counts={counts}
        />

        <p className="muted">
          {/* Always in the page, so a screen reader announces each new result as the list updates. */}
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
        <PendingList>
          {shown.length > 0 && (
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
                        {money(p.price.price, p.price.currency ?? undefined)}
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
                    {/* Straight to the price form: a price is often taken in the shop, on a phone. */}
                    <Link
                      href={`/products/${p.id}#anadir-precio`}
                      className={cn(
                        buttonVariants({
                          variant: p.price ? "secondary" : "primary",
                        }),
                        "w-full sm:w-auto",
                      )}
                    >
                      Añadir precio<span className="sr-only"> a {p.label}</span>
                    </Link>
                  </Cell>
                </Row>
              ))}
            </Table>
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
