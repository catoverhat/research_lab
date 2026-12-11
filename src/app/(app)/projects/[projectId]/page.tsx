import { Badge } from "@/shared/ui/badge";
import { notFound } from "next/navigation";
import { EvidenceSection } from "@/core/findings/evidence-section";
import type { EvidenceWords } from "@/core/findings/schema";
import { listAreas } from "@/core/areas/data";
import { deleteProject, updateProject } from "@/core/projects/actions";
import { loadProject, loadProjectTitle } from "@/core/projects/data";
import { ProjectFields } from "@/core/projects/project-fields";
import { projectModule, projectStatus } from "@/core/projects/schema";
import { label } from "@/shared/format";
import { isId } from "@/shared/ids";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import { Fact } from "@/shared/ui/fact";
import { ActionForm, DeleteButton, SubmitButton } from "@/shared/ui/form";
import { ExperimentsSection } from "@/modules/food/experiments/experiments-section";
import { conclusionWords } from "@/modules/food/experiments/schema";
import { FormulationsSection } from "@/modules/food/formulations/formulations-section";
import { QuestionsSection } from "@/modules/knowledge/questions-section";
import { questionFilters } from "@/modules/knowledge/schema";
import { EvaluationsSection } from "@/modules/tools/evaluations-section";
import { loadToolCatalog } from "@/modules/tools/data";
import { toolFilters } from "@/modules/tools/list";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId)) return { title: "Proyecto" };
  const project = await loadProjectTitle(supabase, projectId);
  return { title: project ? `${project.key} · ${project.title}` : "Proyecto" };
}

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { projectId } = await params;
  const supabase = await requireUser();
  if (!isId(projectId)) notFound();
  const [loaded, areas] = await Promise.all([
    loadProject(supabase, projectId),
    listAreas(supabase),
  ]);
  if (!loaded) notFound();
  const { project, empty } = loaded;
  const area = areas.find((a) => a.id === project.area_id);

  return (
    <>
      <Breadcrumb trail={[{ href: "/", label: "Proyectos" }]}>
        {project.title}
      </Breadcrumb>
      <div className="space-y-3">
        <p className="font-mono text-sm text-on-surface-variant">
          {project.key}
        </p>
        <h1 className="wrap-anywhere">
          {project.title}{" "}
          <Badge status={project.status} className="align-middle">
            {label(projectStatus, project.status)}
          </Badge>
        </h1>
        <p className="muted">
          Tipo: {label(projectModule, project.module)} · Área:{" "}
          {area?.name ?? "Sin área"}
        </p>
        {(project.objective || project.scope) && (
          <dl className="grid gap-4 md:grid-cols-2">
            {project.objective && (
              <Fact name="Objetivo">{project.objective}</Fact>
            )}
            {project.scope && <Fact name="Alcance">{project.scope}</Fact>}
          </dl>
        )}
      </div>
      <details className="card">
        <summary>Editar proyecto</summary>
        <ActionForm
          action={updateProject.bind(null, project.id)}
          warnUnsaved
          className="form-grid"
        >
          <ProjectFields project={project} areas={areas} />
          <div>
            <SubmitButton>Guardar</SubmitButton>
          </div>
        </ActionForm>
        {/* The database blocks it too: a project with data is archived, not deleted. */}
        {empty ? (
          <DeleteButton
            action={deleteProject.bind(null, project.id)}
            className="danger-zone"
            confirm={`¿Borrar el proyecto «${project.key} ${project.title}»?`}
            consequence={`Está vacío, así que no se pierde nada. Se borra para siempre y su clave ${project.key} no se vuelve a usar. Si solo quieres dejar de usarlo, archívalo.`}
          >
            Borrar proyecto
          </DeleteButton>
        ) : (
          <p className="danger-zone muted">
            Tiene datos ({contents[project.module] ?? "hipótesis, hallazgos"}…),
            por eso no se puede borrar. Para dejar de usarlo, abre «Editar
            proyecto» y cambia el estado a «Archivado».
          </p>
        )}
      </details>
      {/* Each research type shows its own sections first, the work of the project: knowledge (questions), tools (evaluations) or food (recipes, experiments). */}
      {project.module === "knowledge" ? (
        <QuestionsSection
          supabase={supabase}
          projectId={project.id}
          estado={questionFilters.parse(await searchParams).estado}
        />
      ) : project.module === "tools" ? (
        // The conclusions of a tools project are each evaluation's findings: no hypotheses, no findings section.
        <EvaluationsSection
          projectId={project.id}
          catalog={await loadToolCatalog(supabase, project.id)}
          filters={toolFilters.parse(await searchParams)}
        />
      ) : (
        <>
          <FormulationsSection supabase={supabase} projectId={project.id} />
          <ExperimentsSection supabase={supabase} projectId={project.id} />
        </>
      )}
      {project.module !== "tools" && (
        <EvidenceSection
          supabase={supabase}
          projectId={project.id}
          words={evidenceWords[project.module]}
        />
      )}
    </>
  );
}

// How each research type names its findings; without one, the general «hallazgos».
const evidenceWords: Record<string, EvidenceWords> = {
  food: conclusionWords,
};

// What keeps a project from being deleted, in the words of its research type.
const contents: Record<string, string> = {
  food: "recetas, hipótesis, conclusiones",
  tools: "evaluaciones y sus hallazgos",
  knowledge: "preguntas, hipótesis, hallazgos",
};
