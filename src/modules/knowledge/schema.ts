import { z } from "zod";
import { texts } from "@/shared/ui/field-messages";
import {
  oneOf,
  optionalDate,
  optionalId,
  optionalText,
  requiredText,
} from "@/shared/forms";

// Glossary, "Módulo de conocimiento": the UI uses these words.
export const questionStatus = {
  open: "Abierta",
  decided: "Decidida",
  applied: "Aplicada",
  checked: "Comprobada",
};

export const outcome = {
  worked: "Funcionó",
  partial: "En parte",
  failed: "No funcionó",
};

// Tones for the badge; a result is not a stored status code of the shared list (the badge says it in words too).
export const outcomeTone: Record<string, "success" | "warning" | "error"> = {
  worked: "success",
  partial: "warning",
  failed: "error",
};

// What each basis means, from the glossary: the legend of the statements.
export const basisMeaning = {
  observed: "Se vio en una prueba o en el código; dice dónde verlo.",
  read: "Se leyó en la fuente original.",
  inferred: "Se dedujo de lo anterior.",
  claimed: "Lo dice un tercero y no se ha comprobado.",
};

// The same four bases as the tool checks (glossary): each module keeps its own copy, as modules do not import each other.
export const statementBasis = {
  observed: "Observado",
  read: "Leído",
  inferred: "Deducido",
  claimed: "Declarado",
};

/** The list filter in the URL. An unknown value is ignored, as if there were none. */
export const questionFilters = z.object({
  estado: oneOf(questionStatus).optional().catch(undefined),
});

// Empty decision = not decided (null): the action then drops the option and the date too. The database
// ties the text and its date together, so the date is asked for here before it reaches it.
export const decisionSchema = z
  .object({
    chosen_option_id: optionalId,
    decision: optionalText,
    decided_on: optionalDate,
  })
  .superRefine((v, ctx) => {
    if (v.decision && !v.decided_on)
      ctx.addIssue({
        code: "custom",
        path: ["decided_on"],
        message: "Pon la fecha de la decisión",
      });
  });

const requiredDate = requiredText.pipe(z.iso.date(texts.badDate));

export const applicationSchema = z.object({
  applied_in: requiredText,
  applied_on: requiredDate,
});

export const outcomeSchema = z.object({
  outcome: z.enum(
    Object.keys(outcome) as [keyof typeof outcome, ...(keyof typeof outcome)[]],
    "Elige el resultado.",
  ),
  outcome_notes: optionalText,
  checked_on: requiredDate,
});
