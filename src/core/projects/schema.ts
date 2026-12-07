import { z } from "zod";
import { oneOf, optionalId, optionalText, requiredText } from "@/shared/forms";

export const projectStatus = {
  planned: "Planificado",
  active: "Activo",
  paused: "En pausa",
  completed: "Terminado",
  archived: "Archivado",
};

export const projectModule = {
  food: "Alimentos",
  tools: "Herramientas",
  knowledge: "Conocimiento",
};

export const projectSchema = z.object({
  title: requiredText,
  status: oneOf(projectStatus),
  objective: optionalText,
  scope: optionalText,
  area_id: optionalId,
});

/** The list filters in the URL. An unknown value is ignored, as if there were no filter. */
export const projectFilters = z.object({
  q: z.string().max(200).catch(""),
  tipo: oneOf(projectModule).optional().catch(undefined),
  estado: oneOf(projectStatus).optional().catch(undefined),
  area: z
    .union([z.literal("none"), z.guid()])
    .optional()
    .catch(undefined),
});

// The type is chosen when the project is created and does not change afterwards.
export const newProjectSchema = projectSchema.extend({
  module: oneOf(projectModule),
});
