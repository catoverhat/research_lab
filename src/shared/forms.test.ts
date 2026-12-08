import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import {
  dbError,
  nonNegativeNumber,
  oneOf,
  optionalBoolean,
  optionalId,
  optionalPositiveNumber,
  optionalText,
  parseForm,
  positiveNumber,
} from "./forms.ts";

const form = (entries: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
};

test("blank inputs become null, never empty strings or zero", () => {
  assert.equal(optionalText.parse("   "), null);
  assert.equal(optionalText.parse(" Munné "), "Munné");
  assert.equal(optionalPositiveNumber.parse(""), null);
  assert.equal(optionalPositiveNumber.parse("8.5"), 8.5);
  assert.equal(optionalId.parse(""), null);
  assert.equal(optionalBoolean.parse(""), null);
  assert.equal(optionalBoolean.parse("false"), false);
});

test("numbers are validated, not coerced", () => {
  assert.equal(positiveNumber.safeParse("0").success, false);
  assert.equal(positiveNumber.safeParse("abc").success, false);
  assert.equal(positiveNumber.safeParse("").success, false);
  assert.equal(nonNegativeNumber.parse("0"), 0);
  assert.equal(nonNegativeNumber.safeParse("-1").success, false);
});

test("parseForm returns data or field errors", () => {
  const schema = z.object({
    name: z.string().min(1),
    unit: oneOf({ g: "g", ml: "ml" }),
  });
  assert.deepEqual(
    parseForm(schema, form({ name: "Leche", unit: "ml", $ACTION_ID: "x" }))
      .data,
    {
      name: "Leche",
      unit: "ml",
    },
  );
  const bad = parseForm(schema, form({ name: "", unit: "kg" }));
  assert.equal(bad.data, undefined);
  assert.ok(bad.state?.fieldErrors?.name);
  assert.ok(bad.state?.fieldErrors?.unit);
});

test("database errors map to form messages", () => {
  assert.match(
    dbError({
      code: "23503",
      message:
        'update or delete on table "products" violates foreign key constraint',
    }).error!,
    /No se puede borrar/,
  );
  assert.match(
    dbError({
      code: "23503",
      message:
        'insert or update on table "product_prices" violates foreign key constraint',
    }).error!,
    /ya no existe/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        "formulation already has recorded experiments; create a new version instead",
    }).error!,
    /versión nueva/,
  );
  // The messages raised by supabase/migrations/20261127162447_domain_rules_in_database.sql.
  assert.match(
    dbError({
      code: "23514",
      message:
        "a recorded experiment cannot go back to planned or cancelled, nor change recipe; delete it instead",
    }).error!,
    /no vuelve a planificado/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        "product has prices or is in recipes; create a new product for another presentation",
    }).error!,
    /tamaño y unidad no cambian/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        'new row for relation "product_prices" violates check constraint "product_prices_currency_dop"',
    }).error!,
    /solo .* DOP/,
  );
  // The prices' void rules (supabase/tests/price_voids.sql).
  assert.match(
    dbError({
      code: "23514",
      message: "a voided price is final; add a new price instead",
    }).error!,
    /anulación es definitiva/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        "only voiding is allowed on a price; add a new price to correct it",
    }).error!,
    /se anula con su motivo/,
  );
  assert.match(
    dbError({
      code: "23514",
      message: "a new price cannot be voided; void it after it exists",
    }).error!,
    /no puede nacer anulado/,
  );
  assert.match(
    dbError({
      code: "23503",
      message:
        'update or delete on table "research_projects" violates foreign key constraint "formulations_project_id_fkey" on table "formulations"',
    }).error!,
    /Solo se puede borrar un proyecto vacío/,
  );
  assert.match(
    dbError({
      code: "23503",
      message:
        'update or delete on table "suppliers" violates foreign key constraint "product_prices_supplier_id_fkey" on table "product_prices"',
    }).error!,
    /únelo con el bueno/,
  );
  assert.match(
    dbError({
      code: "23503",
      message:
        'update or delete on table "hypotheses" violates foreign key constraint "experiments_hypothesis_id_fkey" on table "experiments"',
    }).error!,
    /la pone a prueba un experimento/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        "hypothesis already tested by a recorded experiment: its statement and rationale cannot change",
    }).error!,
    /ya se puso a prueba/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        "experiment already recorded: the hypothesis it tested cannot change",
    }).error!,
    /la hipótesis que puso a prueba no cambia/,
  );
  assert.match(
    dbError({
      code: "23514",
      message: "a supplier cannot be merged into itself",
    }).error!,
    /otro proveedor/,
  );
  assert.match(
    dbError({ code: "P0002", message: "formulation not found" }).error!,
    /ya no existe/,
  );
  assert.match(
    dbError({ code: "PGRST116", message: "0 rows" }).error!,
    /ya no existe/,
  );
  // supabase/migrations/20261127222003_experiment_baseline_and_sensory_stats.sql
  assert.match(
    dbError({
      code: "23514",
      message: "sensory evaluations need a completed or failed experiment",
    }).error!,
    /realizado o fallido/,
  );
  assert.match(
    dbError({
      code: "23514",
      message:
        'new row for relation "experiments" violates check constraint "experiments_baseline_not_self"',
    }).error!,
    /consigo mismo/,
  );
  // supabase/migrations/20261207203514_knowledge_module.sql (named checks)
  const knowledge = (name: string) =>
    dbError({
      code: "23514",
      message: `new row for relation "knowledge_questions" violates check constraint "knowledge_questions_${name}"`,
    }).error!;
  assert.match(
    knowledge("application_needs_decision"),
    /Primero va la decisión/,
  );
  assert.match(
    knowledge("outcome_needs_application"),
    /Primero va la aplicación/,
  );
  assert.match(knowledge("applied_after_decided"), /anterior a la decisión/);
  assert.match(knowledge("checked_after_applied"), /anterior a la aplicación/);
});

test("a duplicate says what the caller knows, and an unknown error says what to do", (t) => {
  assert.equal(
    dbError({ code: "23505", message: "duplicate key" }).error,
    "Ya existe un registro con esos datos.",
  );
  assert.equal(
    dbError(
      { code: "23505", message: "duplicate key" },
      "Ese producto ya está en la receta.",
    ).error,
    "Ese producto ya está en la receta.",
  );
  // Only the code reaches the log: a Postgres message can carry values of the row.
  const log = t.mock.method(console, "error", () => {});
  const { error } = dbError({ code: "XX000", message: "secret value" });
  assert.equal(
    error,
    "No se pudo guardar. Reintenta; si sigue igual, recarga la página.",
  );
  assert.deepEqual(log.mock.calls[0]?.arguments, ["dbError:", "XX000"]);
  assert.match(dbError({ code: "42501", message: "rls" }).error!, /permiso/);
  assert.match(dbError({ code: "22P02", message: "uuid" }).error!, /formato/);
});

test("the server's messages say what to do, like the browser's", () => {
  const message = (schema: z.ZodType, value: string) =>
    schema.safeParse(value).error?.issues[0]?.message;
  assert.equal(message(positiveNumber, ""), "Escribe un número.");
  assert.equal(message(positiveNumber, "x"), "Escribe solo un número.");
  assert.equal(message(positiveNumber, "0"), "Escribe un número mayor que 0.");
  assert.equal(message(nonNegativeNumber, "-1"), "Escribe 0 o más.");
  assert.equal(message(optionalId, "x"), "Elige una opción.");
});
