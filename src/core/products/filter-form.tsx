import { FilterChips } from "@/shared/ui/filter-chips";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Field } from "@/shared/ui/form";
import { SearchField } from "@/shared/ui/search-field";
import Form from "next/form";
import type { ReactNode } from "react";
import { PendingReporter } from "@/shared/ui/pending-results";
import {
  type productFilters,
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
  /** The status line (the count, «Limpiar»), which shares its row with «Ordenar». */
  children: ReactNode;
}>;

// The chips, in order of use: the ones that ask for a new price first. Short labels: the group says
// «Último precio» to a screen reader.
const chips = [
  ["sin-precio", "Sin precio"],
  ["mas-30-dias", "+30 días"],
  ["mas-90-dias", "+90 días"],
  ["7-dias", "Últimos 7 días"],
  ["30-dias", "Últimos 30 días"],
] as const;

export default function FilterForm({
  filtro,
  orden,
  found,
  counts,
  children,
}: Props) {
  return (
    <search>
      {/* replace: each filter applied would otherwise be a step back in the history. */}
      <Form action="/products" replace scroll={false} className="space-y-3">
        <SearchField
          label="Buscar producto"
          placeholder="Producto, marca o ingrediente"
          submitButton
        />
        <FilterChips
          name="filtro"
          legend="Último precio"
          defaultValue={filtro ?? ""}
          options={[
            { value: "", label: "Todos", count: found },
            ...chips.map(([value, label]) => ({
              value,
              label,
              count: counts[value],
            })),
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          {children}
          <Field
            label="Ordenar:"
            name="orden"
            className="flex-row items-center gap-2"
            labelClassName="text-sm text-on-surface-variant"
          >
            <FilterSelect
              name="orden"
              defaultValue={orden}
              className="w-auto border-transparent bg-transparent font-semibold"
            >
              <Options labels={productOrder} />
            </FilterSelect>
          </Field>
        </div>
        <PendingReporter />
      </Form>
    </search>
  );
}
