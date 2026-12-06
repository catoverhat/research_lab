import Link from "next/link";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { createArea, deleteArea, renameArea } from "@/core/areas/actions";
import { listAreas } from "@/core/areas/data";
import { createProject } from "@/core/projects/actions";
import { ProjectFields } from "@/core/projects/project-fields";
import {
  projectFilters,
  projectModule,
  projectStatus,
} from "@/core/projects/schema";
import { searchPattern } from "@/core/projects/search";
import { label, text } from "@/shared/format";
import { must, requireUser } from "@/shared/supabase/server";
import {
  ActionForm,
  DeleteButton,
  Field,
  Input,
  Select,
  SubmitButton,
} from "@/shared/ui/form";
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

  let query = supabase
    .from("v_project_list")
    .select("id, key, title, status, module, objective, area_name")
    .order("area_name", { ascending: true, nullsFirst: false })
    .order("module")
    .order("key_number");
  if (pattern) query = query.ilike("search_text", pattern);
  if (tipo) query = query.eq("module", tipo);
  if (estado) query = query.eq("status", estado);
  if (area)
    query =
      area === "none" ? query.is("area_id", null) : query.eq("area_id", area);

  const [projects, total, areas, areaUse] = await Promise.all([
    query.then(must),
    supabase
      .from("v_project_list")
      .select("id", { count: "exact", head: true })
      .then((r) => {
        must(r);
        return r.count ?? 0;
      }),
    listAreas(supabase),
    supabase
      .from("research_projects")
      .select("area_id")
      .not("area_id", "is", null)
      .then(must),
  ]);
  const inUse = new Map<string, number>();
  for (const p of areaUse)
    if (p.area_id) inUse.set(p.area_id, (inUse.get(p.area_id) ?? 0) + 1);
  const plural = (n: number) => `${n} ${n === 1 ? "proyecto" : "proyectos"}`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Proyectos</h1>
        <Link href="/?nuevo=1#nuevo-proyecto" className={buttonVariants()}>
          Nuevo proyecto
        </Link>
      </div>
      <search>
        <form method="get" className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 sm:min-w-60">
            <Field label="Buscar" name="q">
              <Input
                type="search"
                name="q"
                defaultValue={q}
                autoComplete="off"
                placeholder="Clave, título, objetivo o área"
              />
            </Field>
          </div>
          <Button type="submit" className="sm:order-last">
            Buscar
          </Button>
          <details className="filters w-full" open={facets}>
            <summary>Filtros</summary>
            <div className="grid gap-4 pt-2 sm:contents">
              <div className="sm:w-40">
                <Field label="Tipo" name="tipo">
                  <Select name="tipo" defaultValue={tipo ?? ""}>
                    <option value="">Todos</option>
                    <Options labels={projectModule} />
                  </Select>
                </Field>
              </div>
              <div className="sm:w-40">
                <Field label="Estado" name="estado">
                  <Select name="estado" defaultValue={estado ?? ""}>
                    <option value="">Todos</option>
                    <Options labels={projectStatus} />
                  </Select>
                </Field>
              </div>
              <div className="field sm:w-52">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="area" className="font-semibold">
                    Área
                  </label>
                  <Link href="/?areas=1#areas" className="text-xs">
                    Gestionar áreas
                  </Link>
                </div>
                <select id="area" name="area" defaultValue={area ?? ""}>
                  <option value="">Todas</option>
                  <option value="none">Sin área</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </details>
        </form>
      </search>
      {projects.length === 0 && filtered && (
        <p className="muted" role="status">
          Ningún proyecto coincide con{" "}
          {pattern ? `«${q.trim()}»` : "los filtros elegidos"}.{" "}
          <Link href="/">Limpiar</Link>
        </p>
      )}
      {projects.length === 0 && !filtered && (
        <p className="muted">
          Aún no hay proyectos. Crea el primero con «Nuevo proyecto».
        </p>
      )}
      {projects.length > 0 && (
        <>
          <p className="muted" role="status">
            {filtered
              ? `${projects.length} de ${plural(total)}`
              : plural(projects.length)}
            {filtered && (
              <>
                {" · "}
                <Link href="/">Limpiar</Link>
              </>
            )}
          </p>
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
                <Cell label="Objetivo">{text(p.objective)}</Cell>
              </Row>
            ))}
          </Table>
        </>
      )}
      <details id="nuevo-proyecto" className="card" open={params.nuevo === "1"}>
        <summary>Nuevo proyecto</summary>
        <ActionForm action={createProject} className="form-grid">
          <ProjectFields areas={areas} />
          <div>
            <SubmitButton>Crear proyecto</SubmitButton>
          </div>
        </ActionForm>
      </details>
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
                      confirm={`¿Borrar el área «${a.name}»? Solo se puede si no tiene proyectos.`}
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
