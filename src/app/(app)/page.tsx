import Link from "next/link";
import { badgeClass } from "@/shared/ui/badge";
import { createProject } from "@/core/projects/actions";
import { ProjectFields } from "@/core/projects/project-fields";
import { projectModule, projectStatus } from "@/core/projects/schema";
import { label, text } from "@/shared/format";
import { must, requireUser } from "@/shared/supabase/server";
import { ActionForm, SubmitButton } from "@/shared/ui/form";

export const metadata = { title: "Proyectos" };

export default async function ProjectsPage() {
  const supabase = await requireUser();
  const projects = must(
    await supabase.from("research_projects").select("id, title, module, status, objective").order("created_at", { ascending: false }),
  );

  return (
    <>
      <h1>Proyectos</h1>
      {projects.length === 0 ? (
        <p className="muted">Aún no hay proyectos. Crea el primero con «Nuevo proyecto».</p>
      ) : (
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Título</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Objetivo</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/projects/${p.id}`}>{p.title}</Link>
                </td>
                <td data-label="Tipo">{label(projectModule, p.module)}</td>
                <td data-label="Estado">
                  <span className={badgeClass(p.status)}>{label(projectStatus, p.status)}</span>
                </td>
                <td data-label="Objetivo">{text(p.objective)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
      <details className="card">
        <summary>Nuevo proyecto</summary>
        <ActionForm action={createProject} className="form-grid">
          <ProjectFields />
          <div>
            <SubmitButton>Crear proyecto</SubmitButton>
          </div>
        </ActionForm>
      </details>
    </>
  );
}
