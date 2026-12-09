import { z } from "zod";
import { oneOf, optionalId, optionalText, requiredText } from "@/shared/forms";

// Glossary: "Nivel de evidencia".
export const evidenceLevel = {
  confirmed: "Confirmado",
  preliminary: "Preliminar",
  anecdotal: "Anecdótico",
};

/**
 * How a research type names its findings. Each heading is written out, so the adjective agrees with
 * its noun. `whereFrom` says where they are added, when the type has such a place.
 */
export type EvidenceWords = {
  plural: string;
  /** By evidence level (the keys of `evidenceLevel`). */
  byLevel: Record<string, string>;
  whereFrom?: string;
  citing: string;
};

// Glossary: «Hallazgo» is the general term; a type can use its own (food says «Conclusión»).
export const findingWords: EvidenceWords = {
  plural: "hallazgos",
  byLevel: {
    confirmed: "Hallazgos confirmados",
    preliminary: "Hallazgos preliminares",
    anecdotal: "Hallazgos anecdóticos",
  },
  citing: "Los hallazgos que la citan",
};

// Glossary: "Hipótesis".
export const hypothesisStatus = {
  pending: "Pendiente",
  testing: "En prueba",
  supported: "Respaldada",
  refuted: "Refutada",
  inconclusive: "Inconclusa",
};

export const findingSchema = z.object({
  statement: requiredText,
  evidence_level: oneOf(evidenceLevel),
  hypothesis_id: optionalId,
});

export const hypothesisStatusSchema = z.object({
  status: oneOf(hypothesisStatus),
});

export const hypothesisSchema = z.object({
  statement: requiredText,
  rationale: optionalText,
});
