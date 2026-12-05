import { notFound } from "next/navigation";
import {
  addPrice,
  deleteProduct,
  updateProduct,
} from "@/core/products/actions";
import { loadProduct } from "@/core/products/data";
import { ProductFields } from "@/core/products/product-fields";
import { hasTrend, priceSeries } from "@/core/products/price-series";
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
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";

export const metadata = { title: "Producto" };

const stock = (value: boolean | null) =>
  value == null ? dash : value ? "Sí" : "No";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const supabase = await requireUser();
  const data = await loadProduct(supabase, productId);
  if (!data) notFound();
  const { product: p, prices, ingredientNames, supplierNames } = data;
  const latest = prices[0];
  const series = priceSeries(prices);

  return (
    <>
      <Breadcrumb trail={[{ href: "/products", label: "Productos" }]}>
        {productLabel(p)}
      </Breadcrumb>
      <h1>{productLabel(p)}</h1>

      <section className="card">
        <h2>Precios</h2>
        {hasTrend(series) && (
          <TimeLine
            caption={`Precio del envase en el tiempo${series.length > 1 ? ", por proveedor" : ""} (el último de cada día)`}
            unit="money"
            series={series}
          />
        )}
        {prices.length === 0 ? (
          <p className="muted">Sin precios registrados.</p>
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
            {prices.map((h) => (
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
                <Cell label="Proveedor">
                  {h.url ? (
                    <a href={h.url} target="_blank" rel="noreferrer">
                      {text(h.supplier)}
                    </a>
                  ) : (
                    text(h.supplier)
                  )}
                </Cell>
                <Cell label="Disponible">{stock(h.in_stock)}</Cell>
                <Cell label="Notas" className="whitespace-pre-line">
                  {text(h.notes)}
                </Cell>
              </Row>
            ))}
          </Table>
        )}
        <h3 id="anadir-precio">Añadir precio</h3>
        <p className="muted">
          Los precios no se editan: cada observación es una fila nueva.
        </p>
        <ActionForm
          action={addPrice.bind(null, p.id)}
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
            label="URL donde se vio"
            name="source_url"
            hint="Se guarda como fuente comercial."
          >
            <Input name="source_url" type="url" />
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
        <DeleteButton
          action={deleteProduct.bind(null, p.id)}
          className="danger-zone"
          confirm="¿Borrar este producto? También se borran su historial de precios y su ficha nutricional."
        >
          Borrar producto
        </DeleteButton>
      </details>
    </>
  );
}
