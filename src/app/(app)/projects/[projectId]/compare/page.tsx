import { notFound } from "next/navigation";
import { loadProjectTitle } from "@/core/projects/data";
import { Button } from "@/shared/ui/button";
import { date, label } from "@/shared/format";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { Link } from "@/shared/ui/link";
import { PrintButton } from "@/shared/ui/print-button";
import { Comparison } from "@/modules/food/experiments/comparison";
import { loadComparison } from "@/modules/food/experiments/data";
import { experimentStatus } from "@/modules/food/experiments/schema";

const MAX_RUNS = 12;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await requireUser();
  const project = isId(projectId)
    ? await loadProjectTitle(supabase, projectId)
    : null;
  return {
    title: project
      ? `${project.key} · Comparar experimentos`
      : "Comparar experimentos",
  };
}

export default async function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ e?: string | string[] }>;
}) {
  const [{ projectId }, { e }] = await Promise.all([params, searchParams]);
  // The URL is outside input: keep only valid ids, and a sane number of them.
  const requested = [...new Set([e ?? []].flat())].filter(isId);
  const selected = requested.slice(0, MAX_RUNS);
  const supabase = await requireUser();
  if (!isId(projectId)) notFound();
  // Chosen runs come in the order given; an id from another project is simply not found.
  const data = await loadComparison(supabase, projectId, selected);
  if (!data) notFound();
  const { projectKey, runs, chosen, details } = data;

  return (
    <article className="report space-y-6">
      <Breadcrumb
        trail={[
          { href: "/", label: "Proyectos" },
          {
            href: `/projects/${projectId}#experimentos`,
            label: projectKey,
            ariaLabel: `${projectKey}, sección Experimentos del proyecto`,
          },
        ]}
      >
        Comparar experimentos
      </Breadcrumb>
      {/* No wrap: on a phone the print button (only its icon there) stays beside the title. */}
      <header className="flex items-start justify-between gap-3">
        <h1 className="min-w-0">Comparar experimentos</h1>
        <PrintButton />
      </header>

      {runs.length < 2 ? (
        <p className="muted">
          {runs.length === 0
            ? "Este proyecto no tiene experimentos todavía"
            : "Este proyecto tiene un solo experimento"}
          : hacen falta dos para comparar.{" "}
          <Link href={`/projects/${projectId}#experimentos`}>
            Ir a Experimentos
          </Link>
        </p>
      ) : (
        // A GET form: the selection lives in the URL, so a comparison can be bookmarked or shared.
        <form className="card print:hidden space-y-3">
          <fieldset className="grid gap-1 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold">
              Experimentos (elige de dos a {MAX_RUNS}; la gráfica muestra los
              cuatro primeros de la tabla)
            </legend>
            {runs.map((r) => (
              <label
                key={r.experiment_id}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  name="e"
                  value={r.experiment_id}
                  defaultChecked={selected.includes(r.experiment_id)}
                  className="w-auto"
                />
                {r.code} v{r.version} · {date(r.performed_on, "sin fecha")} ·{" "}
                {label(experimentStatus, r.status)}
              </label>
            ))}
          </fieldset>
          <Button type="submit">Comparar</Button>
        </form>
      )}

      {requested.length > MAX_RUNS && (
        <p className="warning">
          Se comparan los {MAX_RUNS} primeros de los {requested.length} que
          elegiste.
        </p>
      )}
      {details ? (
        <Comparison projectId={projectId} runs={chosen} details={details} />
      ) : (
        runs.length >= 2 && (
          <p className="muted">Elige al menos dos experimentos.</p>
        )
      )}
    </article>
  );
}
