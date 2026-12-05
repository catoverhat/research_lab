import { cx } from "class-variance-authority";
import Link from "next/link";
import { createProduct } from "@/core/products/actions";
import {
  listProducts,
  oldPrice,
  priceFilter,
  priceFilters,
  productFilters,
  productOrder,
} from "@/core/products/list";
import { ProductFields } from "@/core/products/product-fields";
import {
  dash,
  date,
  money,
  productLabel,
  text,
  today,
  unitLabel,
} from "@/shared/format";
import { must, requireUser } from "@/shared/supabase/server";
import { ActionForm, Field, SubmitButton } from "@/shared/ui/form";
import { Options } from "@/shared/ui/options";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";

export const metadata = { title: "Productos" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await requireUser();
  const params = await searchParams;
  const filters = productFilters.parse(params);
  const { q, filtro, orden } = filters;
  const [productsResult, latest, ingredients] = await Promise.all([
    supabase
      .from("products")
      .select("id, brand, name, package_size, unit, ingredients(name)")
      .order("brand")
      .order("name")
      .order("package_size"),
    supabase
      .from("v_product_unit_cost")
      .select("product_id, price, currency, observed_on, supplier, unit_cost"),
    supabase.from("ingredients").select("name").order("name"),
  ]);
  const latestByProduct = new Map(must(latest).map((p) => [p.product_id, p]));
  const day = today();
  const products = must(productsResult).map((p) => {
    const price = latestByProduct.get(p.id);
    return {
      ...p,
      label: productLabel(p),
      ingredient: p.ingredients?.name ?? null,
      price,
      old: oldPrice(price?.observed_on, day),
    };
  });
  const { shown, found, counts } = listProducts(products, filters, day);
  const searched = q.trim() !== "";
  const filtered = searched || Boolean(filtro);
  const plural = (n: number) => `${n} ${n === 1 ? "producto" : "productos"}`;
  // What is applied, by name: «cacao» y «Sin precio».
  const applied = [searched && q.trim(), filtro && priceFilter[filtro]]
    .filter(Boolean)
    .map((s) => `«${s}»`)
    .join(" y ");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Productos</h1>
        <Link href="/products?nuevo=1#nuevo-producto" className="btn">
          Nuevo producto
        </Link>
      </div>
      <search>
        <form method="get" className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 sm:min-w-60">
            <Field label="Buscar" name="q">
              <input
                type="search"
                name="q"
                defaultValue={q}
                autoComplete="off"
                placeholder="Producto, marca o ingrediente"
              />
            </Field>
          </div>
          <div className="w-full sm:w-52">
            <Field label="Último precio" name="filtro">
              <select name="filtro" defaultValue={filtro ?? ""}>
                <option value="">{`Todos (${found})`}</option>
                {priceFilters.map((f) => (
                  <option key={f} value={f}>
                    {`${priceFilter[f]} (${counts[f]})`}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="w-full sm:w-64">
            <Field label="Ordenar" name="orden">
              <select name="orden" defaultValue={orden}>
                <Options labels={productOrder} />
              </select>
            </Field>
          </div>
          <button type="submit" className="btn w-full sm:w-auto">
            Buscar
          </button>
        </form>
      </search>
      {products.length === 0 && (
        <p className="muted">
          Aún no hay productos. Crea el primero con «Nuevo producto».
        </p>
      )}
      {products.length > 0 && shown.length === 0 && (
        <p className="muted" role="status">
          {`Ningún producto coincide con ${applied}. `}
          <Link href="/products">Limpiar</Link>
        </p>
      )}
      {shown.length > 0 && (
        <>
          <p className="muted" role="status">
            {filtered
              ? `${shown.length} de ${plural(products.length)} con ${applied}`
              : plural(products.length)}
            {filtered && (
              <>
                {" · "}
                <Link href="/products">Limpiar</Link>
              </>
            )}
          </p>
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
              <Row key={p.id}>
                <RowTitle>
                  <Link href={`/products/${p.id}`}>{p.label}</Link>
                </RowTitle>
                <Cell label="Ingrediente">{text(p.ingredient)}</Cell>
                <Cell label="Último precio" className="tabular-nums">
                  {p.price ? (
                    <>
                      {money(p.price.price, p.price.currency ?? undefined)}
                      <span className="block text-xs text-on-surface-variant">
                        <span className={cx(p.old && "text-warning")}>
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
                    className={cx(
                      "btn w-full sm:w-auto",
                      p.price && "btn-secondary",
                    )}
                  >
                    Añadir precio<span className="sr-only"> a {p.label}</span>
                  </Link>
                </Cell>
              </Row>
            ))}
          </Table>
        </>
      )}
      <details id="nuevo-producto" className="card" open={params.nuevo === "1"}>
        <summary>Nuevo producto</summary>
        <p className="muted">
          Una presentación concreta: 5 oz y 16 oz de la misma marca son dos
          productos.
        </p>
        <ActionForm action={createProduct} className="form-grid">
          <ProductFields
            ingredientNames={must(ingredients).map((i) => i.name)}
          />
          <div>
            <SubmitButton>Crear producto</SubmitButton>
          </div>
        </ActionForm>
      </details>
    </>
  );
}
