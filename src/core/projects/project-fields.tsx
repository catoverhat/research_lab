import { Link } from "@/shared/ui/link";
import type { Tables } from "@/shared/database/database.types";
import { Field, Input, Select, Textarea } from "@/shared/ui/form";
import { Options } from "@/shared/ui/options";
import { projectModule, projectStatus } from "./schema";

export function ProjectFields({
  project,
  areas,
}: {
  project?: Tables<"research_projects">;
  areas: { id: string; name: string }[];
}) {
  return (
    <>
      <Field label="Título" name="title">
        <Input name="title" required defaultValue={project?.title} />
      </Field>
      {!project && (
        <Field label="Tipo" name="module" hint="No se puede cambiar después.">
          <Select name="module" defaultValue="food">
            <Options labels={projectModule} />
          </Select>
        </Field>
      )}
      <Field
        label="Área"
        name="area_id"
        hint={
          <>
            Lo que se estudia.{" "}
            <Link href="/?areas=1#areas">Gestionar áreas</Link>
          </>
        }
      >
        <Select name="area_id" defaultValue={project?.area_id ?? ""}>
          <option value="">Sin área</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Estado" name="status">
        <Select name="status" defaultValue={project?.status ?? "active"}>
          <Options labels={projectStatus} />
        </Select>
      </Field>
      <Field label="Objetivo" name="objective" wide>
        <Textarea
          name="objective"
          rows={2}
          defaultValue={project?.objective ?? ""}
        />
      </Field>
      <Field label="Alcance" name="scope" wide>
        <Textarea name="scope" rows={2} defaultValue={project?.scope ?? ""} />
      </Field>
    </>
  );
}
