import { z } from "zod";
import { texts } from "@/shared/ui/field-messages";

export type FormState =
  | {
      ok: true;
      /** What the toast says; "" for none (the page says it itself). Always given: there is no default. */
      message: string;
      /**
       * Also leaves «Guardado a las 14:32» next to the button, until the next send: for a save whose
       * result the page shows nowhere else (the fields already held what was typed).
       */
      stamp?: boolean;
      error?: undefined;
      fieldErrors?: undefined;
    }
  | {
      ok?: false;
      error?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      message?: undefined;
      stamp?: undefined;
    }
  | undefined;

const text = z.string().trim();
const number = z.number(texts.badNumber);

// Empty input means "unknown": it is stored as null, never as "" or 0.
const blankToNull = text.transform((v) => v || null);
export const optionalText = blankToNull;
export const requiredText = text.min(1, texts.required);
export const requiredNumber = text.min(1, texts.number).transform(Number);
export const positiveNumber = requiredNumber.pipe(
  number.positive(texts.positive),
);
export const nonNegativeNumber = requiredNumber.pipe(
  number.min(0, texts.atLeast(0)),
);
export const optionalPositiveNumber = text
  .transform((v) => (v === "" ? null : Number(v)))
  .pipe(number.positive(texts.positive).nullable());
export const optionalDate = blankToNull.pipe(
  z.iso.date(texts.badDate).nullable(),
);
export const optionalId = blankToNull.pipe(z.guid(texts.option).nullable());
export const requiredId = z.guid(texts.option);
export const optionalBoolean = z
  .enum(["", "true", "false"])
  .transform((v) => (v === "" ? null : v === "true"));

/** Enum schema from a value -> label map, so the options and the validation share one list. */
export const oneOf = <T extends Record<string, string>>(labels: T) =>
  z.enum(
    Object.keys(labels) as [keyof T & string, ...(keyof T & string)[]],
    texts.option,
  );

export function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  const result = schema.safeParse(Object.fromEntries(formData));
  if (result.success)
    return { data: result.data as z.output<T>, state: undefined };
  const state: FormState = {
    error: "Revisa los campos marcados.",
    fieldErrors: z.flattenError(result.error).fieldErrors as Record<
      string,
      string[]
    >,
  };
  return { data: undefined, state };
}

/**
 * Turns a PostgREST error into a message for the form. `duplicate` says what already exists when
 * the caller knows (a unique constraint with a meaning of its own).
 */
export function dbError(
  error: { code?: string; message: string },
  duplicate = "Ya existe un registro con esos datos.",
): NonNullable<FormState> {
  switch (error.code) {
    case "23505":
      return { error: duplicate };
    case "23503":
      // Deleting a project or a supplier (supabase/migrations/20261208210119_delete_empty_projects_merge_suppliers.sql).
      if (
        error.message.includes('update or delete on table "research_projects"')
      )
        return {
          error:
            "Solo se puede borrar un proyecto vacío. Para dejar de usarlo, cambia su estado a «Archivado» en «Editar proyecto».",
        };
      if (error.message.includes('update or delete on table "suppliers"'))
        return {
          error:
            "Este proveedor tiene precios: únelo con el bueno en vez de borrarlo.",
        };
      // Deleting a hypothesis tested by an experiment (supabase/migrations/20261208214836_freeze_tested_hypotheses.sql).
      if (error.message.includes('update or delete on table "hypotheses"'))
        return {
          error: "Esta hipótesis la pone a prueba un experimento: no se borra.",
        };
      return {
        error: error.message.startsWith("update or delete")
          ? "No se puede borrar: otros registros dependen de este."
          : "Un registro seleccionado ya no existe.",
      };
    // Check violations raised by the domain triggers and constraints (supabase/tests/domain_rules.sql).
    case "23514":
      // Checked first: it also says "recorded experiment" (supabase/migrations/20261208214836_freeze_tested_hypotheses.sql).
      if (error.message.includes("hypothesis already tested"))
        return {
          error:
            "Esta hipótesis ya se puso a prueba en un experimento realizado: su enunciado y su razonamiento no cambian. Si hay que reformularla, crea otra.",
        };
      // Also from supabase/migrations/20261208215250_keep_tested_hypothesis_link.sql.
      if (error.message.includes("experiment already recorded"))
        return {
          error:
            "Este experimento ya se realizó: la hipótesis que puso a prueba no cambia.",
        };
      if (error.message.includes("recorded experiments"))
        return {
          error:
            "La receta tiene experimentos realizados: su composición está congelada. Crea una versión nueva.",
        };
      if (error.message.includes("recorded experiment cannot"))
        return {
          error:
            "Un experimento realizado o fallido no vuelve a planificado ni a cancelado, ni cambia de receta. Si se registró por error, bórralo.",
        };
      if (error.message.includes("product has prices"))
        return {
          error:
            "Este producto ya tiene precios o está en recetas: su tamaño y unidad no cambian. Crea otro producto para esa presentación.",
        };
      if (error.message.includes("product_prices_currency_dop"))
        return { error: "Por ahora los precios solo se registran en DOP." };
      // Prices (supabase/migrations/20261208154447_void_product_prices.sql): voided, never edited.
      if (error.message.includes("a voided price is final"))
        return {
          error:
            "Este precio ya está anulado: la anulación es definitiva. Si hace falta, añade el precio otra vez.",
        };
      if (error.message.includes("only voiding"))
        return {
          error:
            "Un precio no se cambia: se anula con su motivo y se añade el bueno.",
        };
      if (error.message.includes("a new price cannot be voided"))
        return { error: "Un precio nuevo no puede nacer anulado." };
      if (error.message.includes("cannot be merged into itself"))
        return {
          error: "Elige otro proveedor: no se puede unir uno consigo mismo.",
        };
      if (error.message.includes("sensory evaluations need"))
        return {
          error:
            "Solo se evalúa un experimento realizado o fallido: márcalo así y pon su fecha antes.",
        };
      if (error.message.includes("experiments_baseline_not_self"))
        return { error: "Un experimento no puede compararse consigo mismo." };
      // Module "Conocimiento" (supabase/migrations/20261207203514_knowledge_module.sql): messages that hold wherever the refusal comes from.
      if (
        error.message.includes("knowledge_questions_application_needs_decision")
      )
        return { error: "Primero va la decisión: sin ella no hay aplicación." };
      if (
        error.message.includes("knowledge_questions_outcome_needs_application")
      )
        return {
          error: "Primero va la aplicación: sin ella no hay resultado.",
        };
      if (error.message.includes("knowledge_questions_applied_after_decided"))
        return { error: "La aplicación no puede ser anterior a la decisión." };
      if (error.message.includes("knowledge_questions_checked_after_applied"))
        return {
          error: "La comprobación no puede ser anterior a la aplicación.",
        };
      return { error: "Algún valor no cumple las reglas de la base de datos." };
    case "42501":
      return { error: "No tienes permiso para cambiar este registro." };
    case "22P02":
      return {
        error: "Algún dato no tiene el formato esperado. Revisa los campos.",
      };
    case "PGRST116": // .single() found no row (RLS hides what is not yours)
    case "P0002":
      return { error: "El registro ya no existe o no es tuyo." };
    default:
      // Only the code is logged: Postgres messages can carry values of the row.
      console.error("dbError:", error.code);
      return {
        error:
          "No se pudo guardar. Reintenta; si sigue igual, recarga la página.",
      };
  }
}
