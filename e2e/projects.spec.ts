import {
  closeToasts,
  confirmDelete,
  dark,
  expect,
  fill,
  go,
  holdNavigation,
  openDetails,
  openProject,
  phone,
  post,
  shot,
  test,
  toastShown,
  transitionsEnded,
} from "./fixtures";
import type { Page } from "@playwright/test";

const keysOf = async (page: Page) =>
  (await page.locator("tbody tr").allInnerTexts())
    .map((t) => t.match(/^[A-Z]{3}-\d+/)?.[0])
    .filter(Boolean);

// The area name shown in the row of ALI-1 on the project list.
async function aliArea(page: Page) {
  const column = (await page.locator("thead th").allInnerTexts()).indexOf(
    "Área",
  );
  const row = page.locator("tbody tr", { hasText: /^ALI-1/ });
  return (await row.locator("> *").nth(column).innerText()).trim();
}

test("the list shows the project keys, their areas and the count", async ({
  page,
}) => {
  await go(page, "/");
  const keys = await keysOf(page);
  expect(keys, "the list shows the project keys").toEqual(
    expect.arrayContaining(["ALI-1", "HER-1"]),
  );
  const area = await aliArea(page);
  expect(area, "ALI-1 has its area").not.toBe("Sin área");
  await expect(
    page.locator('details select[name="area_id"] option').first(),
    "the project form offers «Sin área» first",
  ).toHaveText("Sin área");
  await shot(page, "projects");
  await phone(page, async () => {
    await shot(page, "projects-movil");
    await openDetails(page, "Áreas");
    await shot(page, "projects-areas-movil");
  });
  await dark(page, () => shot(page, "projects-dark"));
  await expect(
    page.locator("body"),
    "without filters the count is the total",
  ).toContainText(/3 proyectos/, { useInnerText: true });

  // With a filter the filters panel is open on a phone (the page is loaded with it).
  await go(page, "/?tipo=tools");
  await phone(page, async () => {
    await expect(
      page.locator("details.filters"),
      "a filter in the URL opens «Filtros» on a phone",
    ).toHaveJSProperty("open", true);
    await shot(page, "projects-filters-movil");
  });
});

test("«Nuevo proyecto» opens its form and takes the focus there", async ({
  page,
}) => {
  await go(page, "/");
  await page
    .locator("main")
    .getByRole("link", { name: "Nuevo proyecto" })
    .click();
  await expect(page.locator("#nuevo-proyecto")).toHaveJSProperty("open", true);
  await expect(
    page.locator("#nuevo-proyecto summary"),
    "the next Tab goes on from the form, not from the top",
  ).toBeFocused();
});

test("the list is dimmed and busy while a filter loads", async ({ page }) => {
  await go(page, "/");
  const list = page.locator('[data-slot="pending-list"]');
  await expect(list, "idle: not busy").not.toHaveAttribute("aria-busy");
  const release = await holdNavigation(page);
  await page.locator('select[name="tipo"]').selectOption("tools");
  await expect(list).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("status")).toHaveText("Buscando…");
  await transitionsEnded(page);
  await shot(page, "projects-pending");
  release();
  await expect(list, "the results arrived").not.toHaveAttribute("aria-busy");
  await expect(page.getByRole("status")).toContainText("1 de 3 proyectos");
});

test("«Limpiar» also says it is searching while the list loads", async ({
  page,
}) => {
  await go(page, "/?tipo=tools");
  const list = page.locator('[data-slot="pending-list"]');
  const release = await holdNavigation(page);
  await page.getByRole("link", { name: "Limpiar" }).click();
  await expect(list).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("status")).toHaveText("Buscando…");
  release();
  await expect(list).not.toHaveAttribute("aria-busy");
  await expect(page.getByRole("status")).toContainText("3 proyectos");
});

test("search without accents and filters", async ({ page }) => {
  const body = page.locator("body");
  await go(page, "/");
  const allKeys = await keysOf(page);
  const area = await aliArea(page);
  // From the clean list: the search needs its button, and a filter applies as soon as it is chosen.
  const search = async (values: Record<string, string>) => {
    await go(page, "/");
    const form = page.locator("search form");
    for (const [name, value] of Object.entries(values)) {
      const before = page.url();
      if (name === "q") {
        await form.locator('[name="q"]').fill(value);
        await form.getByRole("button", { name: "Buscar" }).click();
      } else await form.locator(`[name="${name}"]`).selectOption(value);
      await expect(page).not.toHaveURL(before);
    }
    await page.waitForLoadState("networkidle");
  };

  await search({ q: "optimizacion" });
  expect(
    await keysOf(page),
    "«optimizacion» (no accent) finds the chocolate project",
  ).toContain("ALI-1");
  await expect(
    body,
    "with a search the count says how many of the total",
  ).toContainText(/1 de \d+ proyectos/, { useInnerText: true });
  await expect(page.locator("search [name=q]")).toHaveAttribute(
    "autocomplete",
    "off",
  );
  await shot(page, "projects-search");
  await search({ tipo: "tools" });
  const toolKeys = await keysOf(page);
  expect(
    toolKeys.includes("HER-1") && toolKeys.every((k) => k?.startsWith("HER-")),
    `Tipo = Herramientas: ${toolKeys}`,
  ).toBe(true);
  await expect(
    page.locator('[name="tipo"]'),
    "the selector keeps the chosen value",
  ).toHaveValue("tools");
  const areaId = await page
    .locator('[name="area"] option', { hasText: area })
    .first()
    .getAttribute("value");
  await search({ area: areaId ?? "" });
  expect(
    await keysOf(page),
    "filtering by the area of ALI-1 keeps it",
  ).toContain("ALI-1");
  await search({ area: "none" });
  expect(
    await keysOf(page),
    "«Sin área» leaves out the projects that have one",
  ).not.toContain("ALI-1");
  await search({ q: "zzzxqj" });
  await expect(body).toContainText("Ningún proyecto coincide con «zzzxqj»");
  await shot(page, "projects-empty");
  await page.locator("main a", { hasText: /^Limpiar$/ }).click();
  await expect(
    page.locator('[name="q"]'),
    "«Limpiar» empties the search",
  ).toHaveValue("");
  await go(page, "/?tipo=nope&area=x&estado=%25");
  expect(await keysOf(page), "unknown filter values are ignored").toEqual(
    allKeys,
  );
});

// The data is real: the test area is created, renamed and deleted; an area in use survives the delete.
test("areas: create, reject a duplicate, rename, delete; one in use stays", async ({
  page,
}) => {
  const areas = page.locator("#areas ul li");
  const areaRow = (name: string) =>
    areas.filter({
      has: page.locator(`input[name="name"][value="${name}"]`),
    });
  const panel = async () => {
    await go(page, "/");
    await openDetails(page, "Áreas");
  };
  const form = page.locator("#areas form.form-grid");
  const create = page.getByRole("button", { name: "Crear área" });
  const created = "Área e2e";
  const renamed = "Área e2e renombrada";

  await panel();
  const area = await aliArea(page);
  const areaCount = await areas.count();
  try {
    await fill(form, { name: created, notes: "Prueba" });
    await post(page, () => create.click());
    await expect(areas).toHaveCount(areaCount + 1);
    await fill(form, { name: "área E2E" });
    await post(page, () => create.click());
    await expect(page.locator("body")).toContainText(
      "Ya existe un registro con esos datos.",
    );
    await panel();
    await shot(page, "projects-areas");
    await expect(areaRow(created), "the new area is listed").toHaveCount(1);
    await areaRow(created).locator('input[name="name"]').fill(renamed);
    await post(page, () =>
      areaRow(created).locator('input[name="name"]').press("Enter"),
    );
    await panel();
    await expect(areaRow(renamed), "the renamed area is listed").toHaveCount(1);
    await post(page, () =>
      confirmDelete(
        page,
        areaRow(renamed).getByRole("button", { name: /^(Borrar|Quitar)/ }),
        /^¿Borrar el área «.+»\?$/,
      ),
    );
    // The row left with its button: the keyboard goes to <main>, not back to the top of the page.
    await expect(page.locator("main")).toBeFocused();
    await panel();
    await expect(areas, "the test area is gone").toHaveCount(areaCount);
    // An area in use offers no delete button (the database refuses it anyway): it says it is in use.
    await expect(
      areaRow(area).getByRole("button", { name: /^(Borrar|Quitar)/ }),
      "an area in use has no delete button",
    ).toHaveCount(0);
    await expect(areaRow(area)).toContainText(/En uso · 1 proyecto/, {
      useInnerText: true,
    });
    await dark(page, async () => {
      await openDetails(page, "Áreas");
      await shot(page, "projects-areas-dark");
    });
    await go(page, "/?areas=1#areas");
    await expect(
      page.locator("#areas"),
      "«Gestionar áreas» opens the panel",
    ).toHaveJSProperty("open", true);
  } finally {
    await panel();
    for (const name of [renamed, created]) {
      const row = areaRow(name);
      if (await row.count())
        await post(page, () =>
          confirmDelete(
            page,
            row.getByRole("button", { name: /^(Borrar|Quitar)/ }),
            /^¿Borrar el área/,
          ),
        );
    }
  }
});

test("a bad project id shows the not-found page", async ({ page }) => {
  const response = await page.goto("/projects/not-a-uuid", {
    waitUntil: "networkidle",
  });
  // With loading.tsx the page streams, so the status is 200 and Next adds noindex.
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("Esto no existe o ya no está");
});

test("the project header names the key, the type and the area", async ({
  page,
}) => {
  await go(page, "/");
  const area = await aliArea(page);
  await openProject(page, "Alimentos");
  await expect(page, "the tab names the key and the title").toHaveTitle(
    /^ALI-1 · /,
  );
  await expect(
    page.locator("nav[aria-label='Migas de pan']"),
    "the key is not repeated in the breadcrumb",
  ).not.toContainText("ALI-1", { useInnerText: true });
  await expect(page.locator("h1").locator("..")).toContainText(
    new RegExp(
      `ALI-1[\\s\\S]*Tipo: Alimentos · Área: ${area.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
    ),
    { useInnerText: true },
  );
  await shot(page, "project-header");
  await phone(page, () => shot(page, "project-header-movil"));
  await dark(page, () => shot(page, "project-header-dark"));
});

// The test projects are created and deleted; the list is left as it was (another test counts it).
test("a project with data cannot be deleted; an empty one can, and its key is not reused", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const title = "Proyecto smoke e2e";
  const button = page.getByRole("button", { name: "Borrar proyecto" });
  const keyOf = async () =>
    (await page.locator("main p.font-mono").first().innerText()).trim();
  let created = false;
  const create = async () => {
    await go(page, "/?nuevo=1#nuevo-proyecto");
    await fill(page.locator("#nuevo-proyecto form"), {
      title,
      module: "food",
    });
    await page.getByRole("button", { name: "Crear proyecto" }).click();
    await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
    // Known to the cleanup from here on.
    created = true;
    return keyOf();
  };
  const remove = async () => {
    await openDetails(page, "Editar proyecto");
    await confirmDelete(page, button, /^¿Borrar el proyecto/);
    created = false;
    await expect(page).toHaveURL(/\/\?aviso=proyecto-borrado$|\/$/);
  };
  const number = (key: string) => Number(key.split("-")[1]);

  // ALI-1 has recipes: no button, and the text says to archive it.
  await go(page, "/");
  await openProject(page, "Alimentos");
  expect(await keyOf()).toBe("ALI-1");
  await openDetails(page, "Editar proyecto");
  await expect(button, "a project with data offers no delete").toHaveCount(0);
  await expect(page.locator("main")).toContainText(
    "Tiene datos (recetas, hipótesis, conclusiones…), por eso no se puede borrar. Para dejar de usarlo, abre «Editar proyecto» y cambia el estado a «Archivado».",
  );

  try {
    const first = await create();
    await openDetails(page, "Editar proyecto");
    await button.click();
    await expect(page.getByRole("alertdialog")).toContainText(
      `su clave ${first} no se vuelve a usar`,
    );
    await page.mouse.move(0, 0);
    await transitionsEnded(page);
    await shot(page, "project-delete-dialog");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await remove();
    await expect(page.getByText("Proyecto borrado.")).toBeVisible();

    const second = await create();
    expect(number(second), "the key did not go back").toBeGreaterThan(
      number(first),
    );
    await remove();
  } finally {
    if (created) {
      await go(page, "/");
      const leftover = page
        .getByRole("link", { name: new RegExp(`^${title}`) })
        .first();
      if (await leftover.count()) {
        await leftover.click();
        await remove();
      }
    }
  }
});

const hypothesesTitle = "Proyecto hipótesis e2e";
const firstHypothesis = "Prueba e2e: más cacao espesa más.";
const editedHypothesis =
  "Prueba e2e: más cacao espesa más, con la misma leche.";
const secondHypothesis = "Prueba e2e: la canela no cambia el sabor.";

// A hypothesis is written in the app, edited while nobody tests it and frozen once a performed
// experiment does. It needs its own project, recipe and experiment, all removed in `finally`.
test("hypotheses: create, edit, delete; one tested by a performed experiment is frozen", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const body = page.locator("body");
  const section = page.locator("#hipotesis");
  const item = (text: string) => section.locator("li", { hasText: text });
  let projectUrl = "";
  let recipeUrl = "";
  let experimentUrl = "";
  try {
    await go(page, "/?nuevo=1#nuevo-proyecto");
    await fill(page.locator("#nuevo-proyecto form"), {
      title: hypothesesTitle,
      module: "food",
    });
    await page.getByRole("button", { name: "Crear proyecto" }).click();
    await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/);
    projectUrl = page.url();

    // Empty: it says how they are added.
    await expect(section).toContainText("Una hipótesis es lo que esperas");

    // Without recipes, «Ir a Recetas» (a link on this page) takes the focus to that section.
    await page.getByRole("link", { name: "Ir a Recetas" }).click();
    await expect(
      page.getByRole("heading", { name: "Recetas", level: 2 }),
      "the section the link leads to takes the focus",
    ).toBeFocused();

    // A project with no hypotheses: the new experiment form links to the section instead of a select.
    await openDetails(page, "Nueva receta");
    await fill(page.locator("#recetas details form"), { code: "HIP-E2E" });
    await page.getByRole("button", { name: "Crear receta" }).click();
    await page.waitForURL(/\/formulations\/[0-9a-f-]{36}$/);
    recipeUrl = page.url();
    await go(page, projectUrl);
    await openDetails(page, "Nuevo experimento");
    const newExperiment = page.locator("#experimentos details form");
    await expect(newExperiment).toContainText(
      "Este proyecto aún no tiene hipótesis.",
    );
    await expect(newExperiment.locator("[name=hypothesis_id]")).toHaveCount(0);
    const toSection = newExperiment.getByRole("link", {
      name: /Hipótesis y conclusiones/,
    });
    await expect(toSection).toBeVisible();
    await expect(toSection).toHaveAttribute("href", /#hipotesis$/);

    // Create two.
    await openDetails(page, "Nueva hipótesis");
    const form = section.locator("details", {
      has: page.getByText("Añadir hipótesis"),
    });
    await fill(form, {
      statement: firstHypothesis,
      rationale: "La mezcla se asienta menos.",
    });
    await post(page, () =>
      form.getByRole("button", { name: "Añadir hipótesis" }).click(),
    );
    await toastShown(page, "Hipótesis añadida.");
    await expect(item(firstHypothesis)).toContainText(
      "La mezcla se asienta menos.",
    );
    await openDetails(page, "Nueva hipótesis");
    await fill(form, { statement: secondHypothesis });
    await post(page, () =>
      form.getByRole("button", { name: "Añadir hipótesis" }).click(),
    );
    await expect(item(secondHypothesis)).toBeVisible();

    // Edit the first one.
    await item(firstHypothesis).getByText("Editar").click();
    await fill(item(firstHypothesis), { statement: editedHypothesis });
    await post(page, () =>
      item(firstHypothesis).getByRole("button", { name: "Guardar" }).click(),
    );
    await expect(item(editedHypothesis)).toBeVisible();
    // Out of the shots: a toast keeps animating.
    await closeToasts(page, /^Cerrar: Hipótesis/);
    await openDetails(page, "Nueva hipótesis");
    await shot(page, "hypotheses");
    await phone(page, () => shot(page, "hypotheses-movil"));
    await dark(page, () => shot(page, "hypotheses-dark"));

    // Without experiments it is deleted, from inside «Editar».
    await item(secondHypothesis).getByText("Editar").click();
    await confirmDelete(
      page,
      item(secondHypothesis).getByRole("button", { name: /^Borrar/ }),
      `¿Borrar la hipótesis «${secondHypothesis}»?`,
    );
    await expect(item(secondHypothesis)).toHaveCount(0);

    // A planned experiment tests it: still editable, no longer deletable.
    await openDetails(page, "Nuevo experimento");
    await fill(newExperiment, { hypothesis_id: "", status: "planned" });
    await newExperiment.locator("[name=formulation_id]").selectOption({
      index: 1,
    });
    await newExperiment.locator("[name=hypothesis_id]").selectOption({
      index: 1,
    });
    await newExperiment
      .getByRole("button", { name: "Crear experimento" })
      .click();
    await page.waitForURL(/\/experiments\/[0-9a-f-]{36}$/);
    experimentUrl = page.url();
    await go(page, projectUrl);
    await expect(item(editedHypothesis)).toContainText("no se borra");
    await expect(
      item(editedHypothesis).getByRole("button", { name: /^Borrar/ }),
    ).toHaveCount(0);
    await expect(item(editedHypothesis).getByText("Editar")).toBeVisible();

    // Performed: frozen, here and in the experiment.
    await go(page, experimentUrl);
    await openDetails(page, "Editar datos del experimento");
    const editForm = page.locator("#capture-edit form");
    await fill(editForm, { status: "completed", performed_on: "2026-12-01" });
    await post(page, () =>
      editForm.locator("button[type=submit]").first().click(),
    );
    await expect(editForm).toContainText("Ya realizado: la hipótesis");
    await expect(editForm.locator("select[name=hypothesis_id]")).toHaveCount(0);
    await go(page, projectUrl);
    await expect(item(editedHypothesis)).toContainText(
      "Un experimento realizado la puso a prueba: su enunciado y su razonamiento ya no cambian",
    );
    await expect(item(editedHypothesis).getByText("Editar")).toHaveCount(0);
    await expect(body).not.toContainText("Se edita, pero no se borra");
    await shot(page, "hypotheses-frozen");
    await phone(page, () => shot(page, "hypotheses-frozen-movil"));
    await dark(page, () => shot(page, "hypotheses-frozen-dark"));
  } finally {
    // Each step on its own: one that fails must neither stop the next nor hide the error of the test.
    const step = async (fn: () => Promise<unknown>) => {
      try {
        await fn();
      } catch (error) {
        console.warn("hypotheses cleanup step failed:", error);
      }
    };
    if (experimentUrl)
      await step(async () => {
        await go(page, experimentUrl);
        await openDetails(page, "Editar datos del experimento");
        await confirmDelete(
          page,
          page.getByRole("button", { name: "Borrar experimento" }),
          /^¿Borrar este experimento/,
        );
        await page.waitForURL(/\/projects\/[0-9a-f-]{36}/);
      });
    if (recipeUrl)
      await step(async () => {
        await go(page, recipeUrl);
        await openDetails(page, "Editar receta");
        await confirmDelete(
          page,
          page.getByRole("button", { name: "Borrar versión" }),
          /^¿Borrar esta versión/,
        );
        await page.waitForURL(/\/projects\/[0-9a-f-]{36}/);
      });
    if (projectUrl) {
      await step(async () => {
        await go(page, projectUrl);
        // With the experiment gone, every hypothesis can be deleted, each from inside its «Editar».
        const items = section.locator("li", {
          has: page.locator("summary", { hasText: "Editar" }),
        });
        while (await items.count()) {
          const left = await items.count();
          await items.first().getByText("Editar").click();
          await confirmDelete(
            page,
            items.first().getByRole("button", { name: /^Borrar/ }),
            /^¿Borrar la hipótesis/,
          );
          await expect(items).toHaveCount(left - 1);
        }
      });
      await step(async () => {
        await go(page, projectUrl);
        await openDetails(page, "Editar proyecto");
        await confirmDelete(
          page,
          page.getByRole("button", { name: "Borrar proyecto" }),
          /^¿Borrar el proyecto/,
        );
      });
    }
  }
});
