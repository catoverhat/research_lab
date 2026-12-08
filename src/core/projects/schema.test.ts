import assert from "node:assert/strict";
import { test } from "node:test";
import { newProjectSchema, projectFilters, projectSchema } from "./schema.ts";

const id = "11111111-1111-4111-8111-111111111111";
const project = {
  title: " Chocolate ",
  status: "active",
  objective: "",
  scope: " ",
  area_id: "",
};

test("a project needs a title and a status; blanks become null", () => {
  assert.deepEqual(projectSchema.parse(project), {
    title: "Chocolate",
    status: "active",
    objective: null,
    scope: null,
    area_id: null,
  });
  const rejected = projectSchema.safeParse({
    ...project,
    title: "",
    status: "gone",
  });
  const messages = Object.fromEntries(
    rejected.error?.issues.map((i) => [i.path[0], i.message]) ?? [],
  );
  assert.equal(messages.title, "Rellena este campo.");
  assert.equal(messages.status, "Elige una opción.");
});

test("the area must be an id when given", () => {
  assert.equal(projectSchema.parse({ ...project, area_id: id }).area_id, id);
  assert.equal(
    projectSchema.safeParse({ ...project, area_id: "x" }).success,
    false,
  );
});

test("a new project also needs its type, one of the known modules", () => {
  assert.equal(
    newProjectSchema.parse({ ...project, module: "tools" }).module,
    "tools",
  );
  assert.equal(newProjectSchema.safeParse(project).success, false);
  assert.equal(
    newProjectSchema.safeParse({ ...project, module: "shopping" }).success,
    false,
  );
});

test("the list filters ignore unknown values instead of failing", () => {
  assert.deepEqual(
    projectFilters.parse({
      q: "choc",
      tipo: "food",
      estado: "paused",
      area: id,
    }),
    { q: "choc", tipo: "food", estado: "paused", area: id },
  );
  assert.deepEqual(projectFilters.parse({ area: "none" }).area, "none");
  const ignored = projectFilters.parse({
    q: "x".repeat(201),
    tipo: "shopping",
    estado: "gone",
    area: "abc",
  });
  assert.deepEqual(ignored, {
    q: "",
    tipo: undefined,
    estado: undefined,
    area: undefined,
  });
});
