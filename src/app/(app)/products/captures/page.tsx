import Form from "next/form";
import { Link } from "@/shared/ui/link";
import { deleteCapture } from "@/core/products/capture-actions";
import {
  captureFilter,
  captureFilters,
  captureName,
  captureState,
  listCaptures,
} from "@/core/products/captures";
import { loadCaptures } from "@/core/products/data";
import { dash, localDate, text } from "@/shared/format";
import { requireUser } from "@/shared/supabase/server";
import { Badge } from "@/shared/ui/badge";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { buttonVariants } from "@/shared/ui/button";
import { FilterSelect } from "@/shared/ui/filter-select";
import { DeleteButton, Field } from "@/shared/ui/form";
import {
  PendingList,
  PendingReporter,
  PendingScope,
  PendingStatus,
} from "@/shared/ui/pending-results";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";

export const metadata = { title: "Capturas" };

// The two states that are not stored codes, so the badge has no tone for them.
const transientTone = { uploading: "warning", incomplete: "error" } as const;

export default async function CapturesPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const supabase = await requireUser();
  const { estado } = captureFilters.parse(await searchParams);
  const captures = await loadCaptures(supabase);
  const { shown, counts } = listCaptures(captures, estado, Date.now());

  return (
    <>
      <Breadcrumb trail={[{ href: "/products", label: "Productos" }]}>
        Capturas
      </Breadcrumb>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Capturas</h1>
        <Link href="/products/capture" className={buttonVariants()}>
          Capturar con fotos
        </Link>
      </div>
      <p className="muted">
        Fotos de productos guardadas para registrarlos después. El agente las
        procesa una a una en Claude Code.
      </p>

      <PendingScope>
        <search>
          <Form action="/products/captures" replace scroll={false}>
            <div className="w-full sm:w-60">
              <Field label="Estado" name="estado">
                <FilterSelect name="estado" defaultValue={estado ?? ""}>
                  <option value="">{`Todas (${captures.length})`}</option>
                  {Object.entries(captureFilter).map(([key, label]) => (
                    <option key={key} value={key}>
                      {`${label} (${counts[key as keyof typeof counts]})`}
                    </option>
                  ))}
                </FilterSelect>
              </Field>
            </div>
            <PendingReporter />
          </Form>
        </search>

        <p className="muted">
          <PendingStatus>
            {estado
              ? `${shown.length} de ${captures.length} ${captures.length === 1 ? "captura" : "capturas"}`
              : `${captures.length} ${captures.length === 1 ? "captura" : "capturas"}`}
          </PendingStatus>
        </p>
        <PendingList>
          {shown.length === 0 ? (
            <p className="muted">
              {captures.length === 0
                ? "Aún no hay capturas. Empieza con «Capturar con fotos»."
                : "No hay capturas en este estado."}
            </p>
          ) : (
            <Table
              head={
                <>
                  <th>Captura</th>
                  <th>Fotos</th>
                  <th>Proveedor</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Resultado</th>
                  <th>
                    <span className="sr-only">Acciones</span>
                  </th>
                </>
              }
            >
              {shown.map((c) => (
                <Row key={c.id}>
                  <RowTitle>
                    {captureName(c)}
                    {c.notes && (
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {c.notes}
                      </span>
                    )}
                  </RowTitle>
                  <Cell label="Fotos">
                    {c.photo_count > 0
                      ? `${c.photo_count} ${c.photo_count === 1 ? "foto" : "fotos"}`
                      : dash}
                  </Cell>
                  <Cell label="Proveedor">{text(c.supplier)}</Cell>
                  <Cell label="Fecha" className="sm:whitespace-nowrap">
                    {localDate(c.created_at)}
                  </Cell>
                  <Cell label="Estado">
                    {/* Uploading is not a code with a tone of its own; an upload that never finished asks for action. */}
                    <Badge
                      status={c.status}
                      tone={
                        transientTone[c.state as keyof typeof transientTone]
                      }
                    >
                      {captureState[c.state]}
                    </Badge>
                  </Cell>
                  <Cell label="Resultado">
                    {c.product ? (
                      <Link href={`/products/${c.product.id}`}>
                        {c.product.label}
                      </Link>
                    ) : c.state === "incomplete" ? (
                      "La subida no terminó"
                    ) : (
                      text(c.outcome_note)
                    )}
                  </Cell>
                  <Cell>
                    {c.status !== "processed" && (
                      <DeleteButton
                        action={deleteCapture.bind(null, c.id)}
                        confirm={`¿Borrar ${captureName(c)} y sus fotos?`}
                        target={captureName(c)}
                      >
                        Borrar
                      </DeleteButton>
                    )}
                  </Cell>
                </Row>
              ))}
            </Table>
          )}
        </PendingList>
      </PendingScope>
    </>
  );
}
