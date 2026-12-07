import Form from "next/form";
import { Link } from "@/shared/ui/link";
import { buttonVariants } from "@/shared/ui/button";
import { ArrivalDetails } from "@/shared/ui/arrival-details";
import { FilterSelect } from "@/shared/ui/filter-select";
import { SearchField } from "@/shared/ui/search-field";
import { Badge } from "@/shared/ui/badge";
import { createArea, deleteArea, renameArea } from "@/core/areas/actions";
import { listAreas } from "@/core/areas/data";
import { createProject } from "@/core/projects/actions";
import { loadProjects } from "@/core/projects/data";
import { ProjectFields } from "@/core/projects/project-fields";
import {
  projectFilters,
  projectModule,
  projectStatus,
} from "@/core/projects/schema";
import { searchPattern } from "@/core/projects/search";
import { label, text } from "@/shared/format";
import { requireUser } from "@/shared/supabase/server";
import {
  ActionForm,
  DeleteButton,
  Field,
  Input,
  SubmitButton,
} from "@/shared/ui/form";
import {
  PendingLinkReporter,
  PendingList,
  PendingReporter,
  PendingScope,
  PendingStatus,
} from "@/shared/ui/pending-results";
import { Options } from "@/shared/ui/options";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";

export const metadata = { title: "Proyectos" };

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await requireUser();
  const params = await searchParams;
  const { q, tipo, estado, area } = projectFilters.parse(params);
  const pattern = searchPattern(q);
  const facets = Boolean(tipo || estado || area);
  const filtered = Boolean(pattern) || facets;

  const [{ projects, total, inUse }, areas] = await Promise.all([
    loadProjects(supabase, { pattern, tipo, estado, area }),
    listAreas(supabase),
  ]);
  const plural = (n: number) => `${n} ${n === 1 ? "proyecto" : "proyectos"}`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Proyectos</h1>
        <Link href="/?nuevo=1#nuevo-proyecto" className={buttonVariants()}>
          Nuevo proyecto
        </Link>
      </div>
      <PendingScope>
        <search>
          {/* replace: each filter applied would otherwise be a step back in the history. */}
          <Form
            action="/"
            replace
            scroll={false}
            className="flex flex-wrap items-end gap-4"
          >
            <div className="min-w-0 flex-1 sm:min-w-60">
              <SearchField
                label="Buscar"
                placeholder="Clave, título, objetivo o área"
                submitButton
              />
            </div>
            <details className="filters w-full" open={facets}>
              <summary>Filtros</summary>
              <div className="grid gap-4 pt-2 sm:contents">
                <div className="sm:w-40">
                  <Field label="Tipo" name="tipo">
                    <FilterSelect name="tipo" defaultValue={tipo ?? ""}>
                      <option value="">Todos</option>
                      <Options labels={projectModule} />
                    </FilterSelect>
                  </Field>
                </div>
                <div className="sm:w-40">
                  <Field label="Estado" name="estado">
                    <FilterSelect name="estado" defaultValue={estado ?? ""}>
                      <option value="">Todos</option>
                      <Options labels={projectStatus} />
                    </FilterSelect>
                  </Field>
                </div>
                <div className="relative sm:w-52">
                  <Field label="Área" name="area">
                    <FilterSelect name="area" defaultValue={area ?? ""}>
                      <option value="">Todas</option>
                      <option value="none">Sin área</option>
                      {areas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </FilterSelect>
                  </Field>
                  {/* Under the select on wider screens without making this field taller than the others. */}
                  <Link
                    href="/?areas=1#areas"
                    className="inline-flex min-h-11 items-center text-sm sm:absolute sm:top-full sm:min-h-6"
                  >
                    Gestionar áreas
                  </Link>
                </div>
              </div>
            </details>
            <PendingReporter />
          </Form>
        </search>
        {/* One region, always in the page, so a screen reader announces each new result as the list updates. */}
        <p className="muted">
          <PendingStatus>
            {projects.length === 0
              ? filtered
                ? `Ningún proyecto coincide con ${pattern ? `«${q.trim()}»` : "los filtros elegidos"}`
                : "Aún no hay proyectos. Crea el primero con «Nuevo proyecto»."
              : filtered
                ? `${projects.length} de ${plural(total)}`
                : plural(projects.length)}
          </PendingStatus>
          {filtered && (
            <>
              {" · "}
              <Link href="/">
                Limpiar
                <PendingLinkReporter />
              </Link>
            </>
          )}
        </p>
        <PendingList>
          {projects.length > 0 && (
            <Table
              head={
                <>
                  <th>Proyecto</th>
                  <th>Tipo</th>
                  <th>Área</th>
                  <th>Estado</th>
                  <th>Objetivo</th>
                </>
              }
            >
              {projects.map((p) => (
                <Row key={p.id}>
                  <RowTitle>
                    <Link href={`/projects/${p.id}`}>
                      <span className="font-mono text-xs text-on-surface-variant">
                        {p.key}
                      </span>{" "}
                      {p.title}
                    </Link>
                  </RowTitle>
                  <Cell label="Tipo" className="sm:whitespace-nowrap">
                    {label(projectModule, p.module)}
                  </Cell>
                  <Cell label="Área" className="sm:whitespace-nowrap">
                    {p.area_name ?? "Sin área"}
                  </Cell>
                  <Cell label="Estado">
                    <Badge status={p.status}>
                      {label(projectStatus, p.status)}
                    </Badge>
                  </Cell>
                  <Cell label="Objetivo">
                    <span className="block sm:max-w-measure">
                      {text(p.objective)}
                    </span>
                  </Cell>
                </Row>
              ))}
            </Table>
          )}
        </PendingList>
      </PendingScope>
      <ArrivalDetails
        id="nuevo-proyecto"
        className="card"
        open={params.nuevo === "1"}
      >
        <summary>Nuevo proyecto</summary>
        <ActionForm action={createProject} className="form-grid" warnUnsaved>
          <ProjectFields areas={areas} />
          <div>
            <SubmitButton>Crear proyecto</SubmitButton>
          </div>
        </ActionForm>
      </ArrivalDetails>
      <details id="areas" className="card" open={params.areas === "1"}>
        <summary>Áreas</summary>
        <p className="muted">
          Renombrar un área cambia el nombre en todos sus proyectos.
        </p>
        {areas.length === 0 ? (
          <p className="muted">Aún no hay áreas.</p>
        ) : (
          <ul className="space-y-3">
            {areas.map((a) => {
              const n = inUse.get(a.id) ?? 0;
              return (
                <li
                  key={a.id}
                  className="grid grid-cols-2 items-center gap-2 border-b border-outline-variant pb-3 last:border-b-0 sm:grid-cols-[1fr_auto_12rem] sm:gap-3 sm:border-b-0 sm:pb-0"
                >
                  <ActionForm
                    action={renameArea.bind(null, a.id)}
                    className="contents"
                  >
                    <div className="col-span-2 sm:col-span-1">
                      <input
                        name="name"
                        required
                        aria-label={`Nombre del área ${a.name}`}
                        defaultValue={a.name}
                      />
                    </div>
                    <SubmitButton
                      variant="secondary"
                      className="w-full sm:w-auto"
                    >
                      Renombrar<span className="sr-only"> {a.name}</span>
                    </SubmitButton>
                  </ActionForm>
                  {n > 0 ? (
                    <span className="muted flex min-h-11 items-center justify-center sm:justify-start">
                      En uso · {plural(n)}
                    </span>
                  ) : (
                    <DeleteButton
                      action={deleteArea.bind(null, a.id)}
                      confirm={`¿Borrar el área «${a.name}»?`}
                      consequence="Solo se puede si no tiene proyectos."
                      target={`el área ${a.name}`}
                      className="[&_button]:w-full sm:[&_button]:w-auto"
                    >
                      Borrar
                    </DeleteButton>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="font-semibold">Nueva área</p>
        <ActionForm action={createArea} className="form-grid" resetOnSuccess>
          <Field
            label="Nombre"
            name="name"
            hint="Nómbrala por lo que se estudia, no por el lugar."
          >
            <Input name="name" required />
          </Field>
          <Field label="Notas" name="notes">
            <Input name="notes" />
          </Field>
          <div>
            <SubmitButton>Crear área</SubmitButton>
          </div>
        </ActionForm>
      </details>
    </>
  );
}
