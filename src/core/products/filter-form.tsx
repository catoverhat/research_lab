import { FilterSelect } from "@/shared/ui/filter-select";
import { Field } from "@/shared/ui/form";
import { SearchField } from "@/shared/ui/search-field";
import Form from "next/form";
import { PendingReporter } from "@/shared/ui/pending-results";
import {
  priceFilter,
  priceFilters,
  productFilters,
  type listProducts,
  productOrder,
} from "@/core/products/list";
import type z from "zod";
import { Options } from "@/shared/ui/options";

type Props = Readonly<{
  filtro: z.infer<typeof productFilters.shape.filtro>;
  orden: z.infer<typeof productFilters.shape.orden>;
  counts: ReturnType<typeof listProducts>["counts"];
  found: number;
}>;

export default function FilterForm({ filtro, orden, found, counts }: Props) {
  // What differs from the default inside «Filtros»: its summary counts it, so a closed panel still says so.
  const inUse =
    Number(Boolean(filtro)) + Number(orden !== productFilters.parse({}).orden);
  return (
    <search>
      {/* replace: each filter applied would otherwise be a step back in the history. */}
      <Form
        action="/products"
        replace
        scroll={false}
        className="flex flex-wrap items-end gap-4"
      >
        <div className="min-w-0 flex-1 sm:min-w-60">
          <SearchField
            label="Buscar"
            placeholder="Producto, marca o ingrediente"
            submitButton
          />
        </div>
        {/* On a phone the selects fold into «Filtros», so the first product is in view; open when one is in use. */}
        <details className="filters w-full" open={inUse > 0}>
          <summary>{inUse > 0 ? `Filtros (${inUse})` : "Filtros"}</summary>
          <div className="grid gap-4 pt-2 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out starting:-translate-y-1 starting:opacity-0 sm:contents">
            <div className="sm:w-52">
              <Field label="Último precio" name="filtro">
                <FilterSelect name="filtro" defaultValue={filtro ?? ""}>
                  <option value="">{`Todos (${found})`}</option>
                  {priceFilters.map((f) => (
                    <option key={f} value={f}>
                      {`${priceFilter[f]} (${counts[f]})`}
                    </option>
                  ))}
                </FilterSelect>
              </Field>
            </div>
            <div className="sm:w-64">
              <Field label="Ordenar" name="orden">
                <FilterSelect name="orden" defaultValue={orden}>
                  <Options labels={productOrder} />
                </FilterSelect>
              </Field>
            </div>
          </div>
        </details>
        <PendingReporter />
      </Form>
    </search>
  );
}
