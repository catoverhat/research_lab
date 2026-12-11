import assert from "node:assert/strict";
import { test } from "node:test";
import { listTools, newVersion, toolFilters } from "./list.ts";

const row = (
  tool_name: string,
  status: string,
  favorable: number,
  evaluated_on: string | null,
  extra: {
    decision?: string;
    recommendation?: string;
    inUse?: boolean;
  } = {},
) => ({
  current: {
    tool_name,
    status,
    favorable,
    evaluated_on,
    decision: extra.decision ?? null,
    recommendation: extra.recommendation ?? null,
  },
  adoptions: extra.inUse ? [{}] : [],
});
const rows = [
  row("Biome", "completed", 5, "2026-12-01", {
    recommendation: "adopt",
    inUse: true,
  }),
  row("Árbol", "completed", 5, "2026-12-03", { decision: "adopt" }),
  row("ESLint", "completed", 3, "2026-11-20", {
    recommendation: "reject",
    inUse: true,
  }),
  row("Knip", "completed", 4, "2026-11-25", {
    recommendation: "reject",
    decision: "adopt",
    inUse: true,
  }),
  row("Dependabot", "planned", 0, null, { inUse: true }),
];
const list = (params: Record<string, string>) =>
  listTools(rows, toolFilters.parse(params));
const names = (params: Record<string, string>) =>
  list(params).shown.map((r) => r.current.tool_name);

test("unknown options are ignored: all tools, by favorable checks", () => {
  assert.deepEqual(toolFilters.parse({ filtro: "x", orden: "y" }), {
    q: "",
    filtro: undefined,
    orden: "favorables",
  });
});

test("default order: most favorable first, ties by most recent, planned last", () => {
  assert.deepEqual(names({}), [
    "Árbol",
    "Biome",
    "Knip",
    "ESLint",
    "Dependabot",
  ]);
});

test("other orders", () => {
  assert.deepEqual(names({ orden: "nombre" }), [
    "Árbol",
    "Biome",
    "Dependabot",
    "ESLint",
    "Knip",
  ]);
  assert.deepEqual(names({ orden: "reciente" }).slice(0, 2), [
    "Árbol",
    "Biome",
  ]);
  assert.equal(names({ orden: "reciente" }).at(-1), "Dependabot");
});

test("search ignores case and accents", () => {
  assert.deepEqual(names({ q: "ARBOL" }), ["Árbol"]);
  assert.equal(list({ q: "arbol" }).found, 1);
});

test("filters and their counts", () => {
  assert.deepEqual(list({}).counts, {
    "sin-decidir": 2,
    planificadas: 1,
    "en-uso-rechazada": 1,
    "en-uso": 4,
  });
  assert.deepEqual(names({ filtro: "sin-decidir" }), ["Biome", "ESLint"]);
  assert.deepEqual(names({ filtro: "planificadas" }), ["Dependabot"]);
  // Knip: the agent said reject, the user decided adopt: the decision counts.
  assert.deepEqual(names({ filtro: "en-uso-rechazada" }), ["ESLint"]);
  assert.equal(list({ filtro: "en-uso" }).shown.length, 4);
});

test("a new version needs the latest and the evaluated one, and they differ", () => {
  assert.equal(newVersion("4.14.0", "4.13.3"), true);
  assert.equal(newVersion("4.13.3", "4.13.3"), false);
  assert.equal(newVersion(null, "4.13.3"), false);
  assert.equal(newVersion("4.14.0", null), false);
});
