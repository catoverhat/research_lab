import Link from "next/link";
import { badgeClass } from "@/shared/ui/badge";
import { notFound } from "next/navigation";
import { EvidenceSection } from "@/core/findings/evidence-section";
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

export const metadata = { title: "Proyecto" };

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const supabase = await requireUser();
  const project = must(await supabase.from("research_projects").select("*").eq("id", projectId).maybeSingle());
  if (!project) notFound();

  return (
    <>
      <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant">
        <Link href="/">Proyectos</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page" className="text-on-surface">
          {project.title}
        </span>
      </nav>
      <div className="space-y-3">
        <h1>
          {project.title} <span className={`${badgeClass(project.status)} align-middle`}>{label(projectStatus, project.status)}</span>{" "}
          <span className="badge align-middle">{label(projectModule, project.module)}</span>
        </h1>
        {(project.objective || project.scope) && (
          <div className="grid gap-4 md:grid-cols-2">
            {project.objective && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-on-surface-variant">Objetivo</p>
                <p className="whitespace-pre-line">{project.objective}</p>
              </div>
            )}
            {project.scope && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-on-surface-variant">Alcance</p>
                <p className="whitespace-pre-line">{project.scope}</p>
              </div>
            )}
          </div>
        )}
      </div>
      <details className="card">
        <summary>Editar proyecto</summary>
        <ActionForm action={updateProject.bind(null, project.id)} className="form-grid">
          <ProjectFields project={project} />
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
