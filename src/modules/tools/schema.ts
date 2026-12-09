import { z } from "zod";
import { type EvidenceWords, findingWords } from "@/core/findings/schema";
import { oneOf, optionalDate, optionalText } from "@/shared/forms";

// A tool's findings are recorded with its evaluation.
export const toolFindingWords: EvidenceWords = {
  ...findingWords,
  whereFrom: "Los hallazgos se registran con su evaluación.",
};

// Glossary, "Módulo de herramientas": the UI uses these words.
export const toolKind = {
  library: "Librería o paquete",
  cli: "Línea de comandos",
  app: "Aplicación",
  service: "Servicio",
  skill: "Skill",
  plugin: "Plugin",
  agent: "Agente",
  mcp_server: "Servidor MCP",
  github_action: "Acción de GitHub",
  other: "Otro",
};

export const evaluationStatus = {
  planned: "Planificada",
  completed: "Realizada",
  cancelled: "Cancelada",
};

// The agent's recommendation and the user's decision share their values.
export const recommendation = {
  adopt: "Adoptar",
  adopt_with_conditions: "Adoptar con condiciones",
  partial: "Solo una parte",
  reject: "No adoptar",
};

export const checkResult = {
  favorable: "A favor",
  unfavorable: "En contra",
  blocking: "Bloquea",
};

export const checkBasis = {
  observed: "Observado",
  read: "Leído",
  inferred: "Deducido",
  claimed: "Declarado",
};

export const criterion = {
  license: "Licencia",
  maintenance: "Mantenimiento",
  footprint: "Qué instala y dónde",
  security: "Seguridad",
  privacy: "Datos y red",
  cost: "Coste",
  overlap: "Solapamiento",
  fit: "Encaje",
};

export const adoptionExtent = {
  full: "Completa",
  partial: "En parte",
};

// Empty = not decided yet (null). A decision without a date is rejected by the database.
export const decisionSchema = z.object({
  decision: optionalText.pipe(oneOf(recommendation).nullable()),
  decided_on: optionalDate,
});
