import {
  dark,
  expect,
  fill,
  go,
  openDetails,
  openProject,
  phone,
  post,
  shot,
  test,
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
  ).toContainText(/2 proyectos/, { useInnerText: true });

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

test("search without accents and filters", async ({ page }) => {
  const body = page.locator("body");
  await go(page, "/");
  const allKeys = await keysOf(page);
  const area = await aliArea(page);
  const search = async (values: Record<string, string>) => {
    const before = page.url();
    await fill(page.locator('form[method="get"]'), {
      q: "",
      tipo: "",
      estado: "",
      area: "",
      ...values,
    });
    await page.getByRole("button", { name: "Buscar" }).first().click();
    await expect(page).not.toHaveURL(before);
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
  dialogs,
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
      areaRow(renamed)
        .getByRole("button", { name: /^(Borrar|Quitar)/ })
        .click(),
    );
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
    expect(
      dialogs.some((m) =>
        /^¿Borrar el área «.+»\? Solo se puede si no tiene proyectos\.$/.test(
          m,
        ),
      ),
      "deleting an area asks first",
    ).toBe(true);
  } finally {
    await panel();
    for (const name of [renamed, created]) {
      const row = areaRow(name);
      if (await row.count())
        await post(page, () =>
          row.getByRole("button", { name: /^(Borrar|Quitar)/ }).click(),
        );
    }
  }
});

test("a bad project id is a 404", async ({ page, browserErrors }) => {
  const response = await page.goto("/projects/not-a-uuid", {
    waitUntil: "networkidle",
  });
  expect(response?.status(), "a bad project id is a 404").toBe(404);
  // The browser logs that expected 404.
  const logged = browserErrors.findIndex((e) => e.includes("404"));
  if (logged >= 0) browserErrors.splice(logged, 1);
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
