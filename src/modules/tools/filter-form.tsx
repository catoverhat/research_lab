import Form from "next/form";
import type { ReactNode } from "react";
import type z from "zod";
import { FilterChips } from "@/shared/ui/filter-chips";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Field } from "@/shared/ui/form";
import { Options } from "@/shared/ui/options";
import { PendingReporter } from "@/shared/ui/pending-results";
import { SearchField } from "@/shared/ui/search-field";
import {
  type listTools,
  toolFilter,
  type toolFilters,
  toolOrder,
} from "./list";

type Props = Readonly<{
  projectId: string;
  filtro: z.infer<typeof toolFilters.shape.filtro>;
  orden: z.infer<typeof toolFilters.shape.orden>;
  counts: ReturnType<typeof listTools>["counts"];
  found: number;
  /** The status line (the count, «Limpiar»), which shares its row with «Ordenar». */
  children: ReactNode;
}>;

// What waits for a decision first, then what is in use.
const chips = Object.entries(toolFilter) as [keyof typeof toolFilter, string][];

export default function FilterForm({
  projectId,
  filtro,
  orden,
  found,
  counts,
  children,
}: Props) {
  return (
    <search>
      {/* replace: each filter applied would otherwise be a step back in the history. */}
      <Form
        action={`/projects/${projectId}`}
        replace
        scroll={false}
        className="space-y-3"
      >
        <SearchField
          label="Buscar herramienta"
          placeholder="Nombre de la herramienta"
          submitButton
        />
        <FilterChips
          name="filtro"
          legend="Estado de la herramienta"
          defaultValue={filtro ?? ""}
          options={[
            { value: "", label: "Todas", count: found },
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
              <Options labels={toolOrder} />
            </FilterSelect>
          </Field>
        </div>
        <PendingReporter />
      </Form>
    </search>
  );
}
