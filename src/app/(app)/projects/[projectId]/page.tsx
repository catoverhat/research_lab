import { cx } from "class-variance-authority";
import Link from "next/link";
import { badgeClass } from "@/shared/ui/badge";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EvidenceSection } from "@/core/findings/evidence-section";
import { listAreas } from "@/core/areas/data";
import { updateProject } from "@/core/projects/actions";
import { ProjectFields } from "@/core/projects/project-fields";
import { projectModule, projectStatus } from "@/core/projects/schema";
import { label } from "@/shared/format";
import { must, requireUser } from "@/shared/supabase/server";
import { ActionForm, SubmitButton } from "@/shared/ui/form";
import { ExperimentsSection } from "@/modules/food/experiments/experiments-section";
import { FormulationsSection } from "@/modules/food/formulations/formulations-section";
import { EvaluationsSection } from "@/modules/tools/evaluations-section";
import { InventorySection } from "@/modules/tools/inventory-section";

const isId = (id: string) => z.guid().safeParse(id).success;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId)) return { title: "Proyecto" };
  const project = must(
    await supabase
      .from("research_projects")
      .select("key, title")
      .eq("id", projectId)
      .maybeSingle(),
  );
  return { title: project ? `${project.key} · ${project.title}` : "Proyecto" };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId)) notFound();
  const [project, areas] = await Promise.all([
    supabase
      .from("research_projects")
      .select("*")
      .eq("id", projectId)
      .maybeSingle()
      .then(must),
    listAreas(supabase),
  ]);
  if (!project) notFound();
  const area = areas.find((a) => a.id === project.area_id);

  return (
    <>
      <nav
        aria-label="Migas de pan"
        className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant"
      >
        <Link href="/">Proyectos</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page" className="text-on-surface">
          {project.title}
        </span>
      </nav>
      <div className="space-y-3">
        <p className="font-mono text-sm text-on-surface-variant">
          {project.key}
        </p>
        <h1>
          {project.title}{" "}
          <span className={cx(badgeClass(project.status), "align-middle")}>
            {label(projectStatus, project.status)}
          </span>
        </h1>
        <p className="muted">
          Tipo: {label(projectModule, project.module)} · Área:{" "}
          {area?.name ?? "Sin área"}
        </p>
        {(project.objective || project.scope) && (
          <div className="grid gap-4 md:grid-cols-2">
            {project.objective && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-on-surface-variant">
                  Objetivo
                </p>
                <p className="whitespace-pre-line">{project.objective}</p>
              </div>
            )}
            {project.scope && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-on-surface-variant">
                  Alcance
                </p>
                <p className="whitespace-pre-line">{project.scope}</p>
              </div>
            )}
          </div>
        )}
      </div>
      <details className="card">
        <summary>Editar proyecto</summary>
        <ActionForm
          action={updateProject.bind(null, project.id)}
          className="form-grid"
        >
          <ProjectFields project={project} areas={areas} />
          <div>
            <SubmitButton>Guardar</SubmitButton>
          </div>
        </ActionForm>
      </details>
      <EvidenceSection supabase={supabase} projectId={project.id} />
      {/* Each research type shows its own sections here: tools (evaluations, inventory) or food (recipes, experiments). */}
      {project.module === "tools" ? (
        <>
          <EvaluationsSection supabase={supabase} projectId={project.id} />
          <InventorySection supabase={supabase} />
        </>
      ) : (
        <>
          <FormulationsSection supabase={supabase} projectId={project.id} />
          <ExperimentsSection supabase={supabase} projectId={project.id} />
        </>
      )}
    </>
  );
}
