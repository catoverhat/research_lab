import { z } from "zod";
import { oneOf, optionalText, requiredText } from "@/shared/forms";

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
};

export const projectSchema = z.object({
  title: requiredText,
  status: oneOf(projectStatus),
  objective: optionalText,
  scope: optionalText,
});

// The type is chosen when the project is created and does not change afterwards.
export const newProjectSchema = projectSchema.extend({ module: oneOf(projectModule) });
