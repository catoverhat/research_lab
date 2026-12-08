import {
  confirmDelete,
  toastShown,
  dark,
  EMAIL,
  expect,
  fill,
  closeToasts,
  go,
  openDetails,
  openProject,
  phone,
  post,
  shot,
  test,
} from "./fixtures";

test("the project page lists recipes and experiments", async ({ page }) => {
  await go(page, "/");
  await openProject(page, "Alimentos");
  await expect(page.locator("#recetas tbody tr").first()).toBeVisible();
  await expect(page.locator("#experimentos tbody tr").first()).toBeVisible();
  await expect(page.locator("body")).toContainText("Hipótesis y conclusiones");
  await phone(page, () => shot(page, "project-movil"));
});

const statement = "Prueba e2e: la versión nueva puntúa más alto.";
// What the long journey below created or changed, for `cleanup`. Module state, not test locals, so
// the cleanup also runs after a timeout (when the test's own page is already closed).
const made = {
  newVersionUrl: "",
  experimentUrl: "",
  referenceUrl: "",
  frozenUrl: "",
  projectUrl: "",
  originalVerdict: undefined as string | undefined,
  originalNote: undefined as string | undefined,
  conclusionAdded: false,
};

test.afterEach(async ({ browser }, testInfo) => {
  const {
    newVersionUrl,
    experimentUrl,
    referenceUrl,
    frozenUrl,
    projectUrl,
    originalVerdict,
    originalNote,
    conclusionAdded,
  } = made;
  Object.assign(made, {
    newVersionUrl: "",
    experimentUrl: "",
    referenceUrl: "",
    frozenUrl: "",
    projectUrl: "",
    originalVerdict: undefined,
    originalNote: undefined,
    conclusionAdded: false,
  });
  if (!(newVersionUrl || experimentUrl || frozenUrl)) return;
  // A page of its own: after a timeout the test's page is closed.
  const { baseURL, viewport } = testInfo.project.use;
  const context = await browser.newContext({
    baseURL,
    viewport,
    storageState: "e2e/.auth/user.json",
  });
  const page = await context.newPage();
  const body = page.locator("body");
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  const rowForm = "section:first-of-type tbody tr:first-child form";
  const verdict = page.locator("section form [name=status]").first();
  // Clean up, in the order the data depends on itself. Each step runs alone: one that fails does
  // not skip the rest.
  const attempt = async (step: () => Promise<void>) => {
    try {
      await step();
    } catch (error) {
      console.error("e2e cleanup failed:", error);
    }
  };
  if (frozenUrl && originalNote !== undefined) {
    const notes = originalNote;
    await attempt(async () => {
      await go(page, frozenUrl);
      await fill(page.locator(rowForm), { notes });
      await post(page, () =>
        page.locator(`${rowForm} button[type=submit]`).first().click(),
      );
    });
  }
  if (experimentUrl && originalVerdict !== undefined) {
    const restored = originalVerdict;
    await attempt(async () => {
      await go(page, experimentUrl);
      await verdict.selectOption(restored);
      await post(page, () => button("Guardar veredicto").click());
    });
  }
  if (experimentUrl && conclusionAdded) {
    await attempt(async () => {
      await go(page, experimentUrl);
      const conclusion = page.locator("li", { hasText: statement });
      if (await conclusion.count()) {
        await post(page, () =>
          confirmDelete(
            page,
            conclusion.getByRole("button", { name: /^Borrar/ }),
            /^¿Borrar esta conclusión\?$/,
          ),
        );
        await expect(body).not.toContainText(statement);
      }
    });
  }
  if (referenceUrl) {
    await attempt(async () => {
      await go(page, referenceUrl);
      const scores = page.locator("tr", { hasText: "e2e-ana" });
      if (await scores.count()) {
        await post(page, () =>
          confirmDelete(
            page,
            scores.getByRole("button", { name: /^Borrar/ }),
            /^¿Borrar todas las notas de .+ en este experimento\?$/,
          ),
        );
        await expect(body).not.toContainText("e2e-ana");
      }
    });
  }
  if (experimentUrl) {
    await attempt(async () => {
      await go(page, experimentUrl);
      await openDetails(page, "Editar datos del experimento");
      await confirmDelete(
        page,
        button("Borrar experimento"),
        /^¿Borrar este experimento\?/,
      );
      await expect(page).not.toHaveURL(experimentUrl);
    });
  }
  if (newVersionUrl) {
    await attempt(async () => {
      await go(page, newVersionUrl);
      await openDetails(page, "Editar receta");
      await confirmDelete(
        page,
        button("Borrar versión"),
        /^¿Borrar esta versión de la receta\?/,
      );
      await expect(page).toHaveURL(projectUrl);
    });
  }
  await context.close();
});

// One long journey: each step needs what the one before created. Whatever it created is deleted at
// the end, in `test.afterEach`, guarded by what was actually created.
test("a recipe version, an experiment and its report, then the comparator", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const body = page.locator("body");
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  const firstRows = page.locator("section:first-of-type tbody tr");
  const rowForm = "section:first-of-type tbody tr:first-child form";
  const editForm = page.locator("#capture-edit form");
  const saveEdit = () =>
    post(page, () => editForm.locator("button[type=submit]").first().click());
  const verdict = page.locator("section form [name=status]").first();

  await go(page, "/");
  await openProject(page, "Alimentos");
  await expect(page.locator("#recetas")).toBeVisible();
  made.projectUrl = page.url();

  // a tested recipe is frozen
  const completedExperiment = await page
    .locator("#experimentos tbody tr", { hasText: /Realizado/ })
    .first()
    .locator("a")
    .first()
    .getAttribute("href");
  expect(completedExperiment, "a completed experiment exists").toBeTruthy();
  made.referenceUrl = completedExperiment as string;
  const referenceId = made.referenceUrl.split("/").at(-1);
  await go(page, made.referenceUrl);
  await page.locator('a[href*="/formulations/"]').first().click();
  await expect(body).toContainText("cantidades y productos congelados");
  const frozenIngredients = await firstRows.count();
  await expect(
    page.locator('[name="product_id"]'),
    "no add-ingredient form when frozen",
  ).toHaveCount(0);
  await expect(
    page.locator('tbody input[name="quantity"]:not([type="hidden"])'),
    "a frozen quantity is text, not a field",
  ).toHaveCount(0);
  await phone(page, async () => {
    await expect(
      page
        .locator("section:first-of-type tbody tr:first-child label")
        .filter({ hasText: "Notas" }),
      "on a phone each ingredient card names its notes field",
    ).toBeVisible();
    await shot(page, "recipe-frozen-movil");
  });

  // ingredient notes stay editable on a frozen recipe
  const note = "Observación: nota editada en receta congelada";
  // The recipe is real data: remember its note to put it back in `afterEach`.
  const frozenNote = page.locator(`${rowForm} [name="notes"]`);
  made.originalNote = await frozenNote.inputValue();
  made.frozenUrl = page.url();
  await fill(page.locator(rowForm), { notes: note });
  await post(page, () =>
    page.locator(`${rowForm} button[type=submit]`).first().click(),
  );
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator(`${rowForm} [name="notes"]`)).toHaveValue(note);
  const frozenTitle = await page.locator("h1").innerText();

  // a new version
  await button("Crear versión nueva").click();
  // Registered as soon as it exists (without the notice's query), so the cleanup deletes it
  // whatever fails next.
  await page.waitForURL(
    (url) =>
      /\/formulations\/[0-9a-f-]{36}$/.test(url.pathname) &&
      url.href !== made.frozenUrl,
  );
  const created = new URL(page.url());
  made.newVersionUrl = created.origin + created.pathname;
  // The notice's key leaves the URL after mounting: wait for the clean one.
  await expect(page).toHaveURL(/\/formulations\/[0-9a-f-]{36}$/);
  await expect(body).toContainText("Borrador");
  const [, code, version] = frozenTitle.match(/^(\S+) v(\d+)/) ?? [];
  const h1 = await page.locator("h1").innerText();
  expect(h1).toMatch(new RegExp(`^${code} v\\d+`));
  expect(
    Number(h1.match(/ v(\d+)/)?.[1]),
    "higher version number",
  ).toBeGreaterThan(Number(version));
  await expect(firstRows, "ingredients copied").toHaveCount(frozenIngredients);
  await expect(body).not.toContainText(/congelados/);

  // a quantity of 0 is refused before sending, next to its field, in the editable row
  // Out of the shots (a toast keeps animating, and dark mode waits for the animations to end).
  await closeToasts(page, /^Cerrar: Versión nueva/);
  const rowQuantity = page.locator(`${rowForm} [name="quantity"]`);
  await fill(page.locator(rowForm), { quantity: "0" });
  await page.locator(`${rowForm} button[type=submit]`).first().click();
  await expect(page.locator(rowForm)).toContainText(
    "Escribe un número mayor que 0.",
  );
  await expect(rowQuantity).toHaveAttribute("aria-invalid", "true");
  await expect(rowQuantity).toBeFocused();
  await shot(page, "recipe-row-error");
  // Not `dark`: on this page the animations it waits for stand still for a few seconds after the switch.
  const toggle = page.getByRole("button", {
    name: "Cambiar entre modo claro y oscuro",
  });
  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.waitForTimeout(1000);
  await shot(page, "recipe-row-error-dark");
  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.waitForTimeout(1000);
  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "recipe-row-error-movil");
  if (desktop) await page.setViewportSize(desktop);

  // change a quantity, add and remove an ingredient
  await fill(page.locator(rowForm), { quantity: "7" });
  await post(page, () =>
    page.locator(`${rowForm} button[type=submit]`).first().click(),
  );
  const options = await page
    .locator('[name="product_id"] option:not([disabled])')
    .evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
  await page.locator('[name="product_id"]').selectOption(options.at(-1) ?? "");
  await fill(page.locator("section:first-of-type > form"), { quantity: "3" });
  await button(/^Añadir ingrediente/).click();
  await expect(firstRows).toHaveCount(frozenIngredients + 1);
  await confirmDelete(
    page,
    firstRows.last().getByRole("button", { name: /^(Borrar|Quitar)/ }),
    /^¿Quitar .+ de la receta\?$/,
  );
  await expect(firstRows).toHaveCount(frozenIngredients);
  await toastShown(page, "Ingrediente quitado.");
  // The row left with its button: the keyboard goes to the heading of its section.
  await expect(
    page.getByRole("heading", { name: "Ingredientes" }),
  ).toBeFocused();

  // a serving size without unit is rejected
  await openDetails(page, "Editar receta");
  await fill(page.locator("details form"), {
    serving_size: "250",
    serving_unit: "",
  });
  await page.locator("details form button[type=submit]").first().click();
  await expect(body).toContainText("Indica el tamaño de la ración y su unidad");
  const serving = page.locator("details [name=serving_size]").first();
  await expect(serving).toHaveAttribute("aria-invalid", "true");
  expect(
    await serving.evaluate((e) =>
      e
        .getAttribute("aria-describedby")
        ?.split(" ")
        .map((id) => document.getElementById(id)?.textContent)
        .join(" "),
    ),
    "the error describes its field",
  ).toMatch(/Indica el tamaño de la ración/);
  expect(
    await serving.evaluate(
      (e) => (e as HTMLInputElement).labels?.[0]?.textContent,
    ),
    "the label names only the control (error and hint are descriptions)",
  ).toBe("Tamaño de la ración");
  await expect(serving, "focus goes to the field to fix").toBeFocused();

  // an experiment: the date rule is a unit test (experiments/schema.test.ts); then the recipe freezes
  await go(page, made.projectUrl);
  await openDetails(page, "Nuevo experimento");
  await page
    .locator('#experimentos details [name="formulation_id"]')
    .selectOption(made.newVersionUrl.split("/").at(-1) ?? "");
  const newExperiment = page.locator("#experimentos details form");
  await fill(newExperiment, { status: "planned", conditions: "Smoke" });
  await button("Crear experimento").click();
  // The notice's key leaves the URL after mounting: wait for the clean one before reading it.
  await expect(page).toHaveURL(/\/experiments\/[0-9a-f-]{36}$/);
  made.experimentUrl = page.url();
  const experimentId = made.experimentUrl.split("/").at(-1);
  await expect(body).toContainText("Registrar datos");
  await expect(body).toContainText(
    "La evaluación sensorial se registra cuando el experimento está realizado",
  );
  await openDetails(page, "Editar datos del experimento");
  await fill(editForm, { performed_on: "2026-11-27", status: "completed" });
  await saveEdit();

  // a completed experiment is only offered completed/failed; the database refusing
  // «planned» is pgTAP (domain_rules.sql) and its message is forms.test.ts
  const status = editForm.locator("[name=status]");
  await expect(status.locator("option")).toHaveCount(2);
  expect(
    await status
      .locator("option")
      .evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value)),
  ).toEqual(["completed", "failed"]);
  await go(page, made.newVersionUrl);
  await expect(body).toContainText("cantidades y productos congelados");

  // report: compare with the earlier run of the original recipe
  await go(page, made.experimentUrl);
  await openDetails(page, "Editar datos del experimento");
  await editForm
    .locator("[name=baseline_experiment_id]")
    .selectOption(referenceId ?? "");
  await saveEdit();
  await expect(body).toContainText("Comparado con");
  await expect(
    body,
    "what changes against the reference (the quantity edited above)",
  ).toContainText(/Cambia/);

  // report: two evaluators here, one on the reference
  const evaluate = async (scores: Record<string, string>) => {
    await openDetails(page, "Registrar evaluación sensorial");
    await fill(page.locator("#capture-evaluation form"), scores);
    await post(page, () =>
      page
        .locator("#capture-evaluation form button[type=submit]")
        .first()
        .click(),
    );
    await expect(body).toContainText(scores.evaluator ?? "");
  };
  await openDetails(page, "Registrar evaluación sensorial");
  await expect(
    page.locator("#capture-evaluation [name=evaluator]"),
    "the signed-in person (no name saved: the start of the email) is proposed as evaluator",
  ).toHaveValue(EMAIL.split("@")[0] ?? "");
  // Each scale has its own «Sin evaluar» option, marked at the start (docs/scales.md).
  await shot(page, "evaluation-form", { waive: ["repeated-container-text"] });
  // Liking on the hedonic scale (1-9); dulzor on the JAR scale (-2 to +2, 0 = justo).
  await evaluate({
    evaluator: "e2e-ana",
    score__overall: "8",
    score__dulzor: "1",
    comment: "Más intenso",
  });
  await evaluate({
    evaluator: "e2e-luis",
    score__overall: "7",
    score__dulzor: "0",
  });
  await go(page, made.referenceUrl);
  await evaluate({
    evaluator: "e2e-ana",
    score__overall: "6",
    score__dulzor: "-1",
  });
  await go(page, made.experimentUrl);
  const text = { useInnerText: true };
  await expect(
    body,
    "overall mean of the two evaluators, on the 9-point scale",
  ).toContainText(/7[.,]5 \/ 9/, text);
  await expect(body, "overall difference against the reference").toContainText(
    /▲ \+1[.,]5 vs referencia/,
    text,
  );
  await expect(
    page.locator('[aria-label="Cifras clave"] > div').first(),
    "one evaluation on the reference: the score difference is not called better or worse",
  ).not.toContainText(/\((mejor|peor)\)/, text);
  // Each dot scale is drawn twice (phone and desktop geometry); only the shown ones count.
  // One chart per scale: Global (liking) and Dulzor (adjustment) never share an axis.
  const dotScales = page.locator("figure svg[role=img]");
  await expect
    .poll(
      () =>
        dotScales.evaluateAll((s) =>
          s
            .filter((x) => x.checkVisibility())
            .map((x) => x.querySelectorAll("g > title").length),
        ),
      { message: "one dot scale per scale: Global, then Dulzor" },
    )
    .toEqual([1, 1]);
  const dotLabels = (
    await dotScales.evaluateAll((s) =>
      s.map((x) => x.getAttribute("aria-label")),
    )
  ).join(" | ");
  expect(dotLabels).toMatch(/Global: media 7[.,]5.*referencia 6/);
  expect(dotLabels, "JAR means keep their sign").toMatch(
    /Dulzor: media \+0[.,]5 \(de 0 a \+1\), referencia −1/,
  );
  await expect(
    body,
    "JAR counts the answers on each side of «justo»",
  ).toContainText(/Le falta\s+Justo\s+Se pasa/, text);
  await expect(body).toContainText(/Evaluado por 2 personas/);
  await shot(page, "experiment-report");
  // The first row of the recipe table (the one with a «Cantidad» column), as the person reads it.
  const quantityRowText = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll("table")]
          .find((t) =>
            [...t.querySelectorAll("thead th")].some(
              (th) => th.textContent === "Cantidad",
            ),
          )
          ?.querySelector<HTMLElement>("tbody tr")?.innerText ?? "",
    );
  expect(
    await quantityRowText(),
    "on a desktop the column header names the column, not each cell",
  ).not.toMatch(/Cantidad/);
  await phone(page, async () => {
    expect(
      await dotScales.evaluateAll(
        (s) =>
          s
            .find((x) => x.checkVisibility())
            ?.getAttribute("viewBox")
            ?.split(" ")[2],
      ),
      "on a phone the chart uses its narrow geometry (labels stay readable)",
    ).toBe("300");
    expect(
      await quantityRowText(),
      "on a phone each table row is a card whose cells show their column",
    ).toMatch(/Cantidad/);
    await shot(page, "experiment-report-movil");
  });

  // report: a conclusion and the hypothesis verdict
  await openDetails(page, "Editar datos del experimento");
  const hypothesisId = await editForm
    .locator("[name=hypothesis_id] option:nth-child(2)")
    .getAttribute("value");
  await editForm
    .locator("[name=hypothesis_id]")
    .selectOption(hypothesisId ?? "");
  await saveEdit();
  await expect(body).toContainText("Estado actual de la hipótesis");
  made.originalVerdict = await verdict.inputValue();
  await openDetails(page, "Añadir conclusión");
  await fill(page.locator("#capture-conclusion form"), { statement });
  made.conclusionAdded = true;
  await post(page, () =>
    page
      .locator("#capture-conclusion form button[type=submit]")
      .first()
      .click(),
  );
  await expect(body).toContainText(statement);
  await verdict.selectOption("supported");
  await post(page, () => button("Guardar veredicto").click());
  await expect(body).toContainText(
    "(considera todos los experimentos): Respaldada",
  );

  // report: the print view hides navigation and capture
  await page.emulateMedia({ media: "print" });
  expect(
    await page.evaluate(() => [
      document.querySelector("header:has(nav)")?.checkVisibility(),
      document.querySelector("#capture-edit")?.checkVisibility(),
      document.querySelector("#section-4")?.checkVisibility(),
    ]),
    "print shows the report, not the navigation or the capture forms",
  ).toEqual([false, false, true]);
  // print:hidden must win over the element's other display utilities (flex, grid, sm:flex).
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('[class~="print:hidden"]')]
        .filter((el) => el.checkVisibility())
        .map((el) => el.outerHTML.slice(0, 80)),
    ),
    "every print:hidden element is hidden when printing",
  ).toEqual([]);
  await shot(page, "experiment-report-print");
  await page.emulateMedia({ media: "screen" });

  // theme: the toggle switches to dark and the choice survives a reload
  await dark(page, () => shot(page, "experiment-report-dark"));

  // comparator: grouped bars and the tables
  await go(
    page,
    `${made.projectUrl}/compare?e=${experimentId}&e=${referenceId}&e=not-a-uuid`,
  );
  await expect(page.locator(".recharts-surface").first()).toBeAttached();
  await expect(body).toContainText(/Composición/);
  await expect(body, "overall with its n and spread").toContainText(
    /7[.,]5 \(n=2, desv\. 0[.,]71\)/,
    text,
  );
  await expect(body, "one evaluation: no spread").toContainText(
    /6 \(n=1\)/,
    text,
  );
  await expect(
    body,
    "the adjustment mean keeps its sign, with its counts",
  ).toContainText(/\+0[.,]5 \(n=2\)\s*le falta 0 · justo 1 · se pasa 1/, text);
  await expect(
    page.locator(".recharts-wrapper"),
    "one chart per scale: liking and adjustment",
  ).toHaveCount(2);
  await expect(
    page.locator("tr.font-semibold [data-slot=badge]").first(),
    "rows that change are marked «Cambia»",
  ).toBeAttached();
  await shot(page, "compare");
  await phone(page, async () => {
    // Recharts measures its box after hydration: wait for the bars to draw.
    await expect(
      page.locator(".recharts-wrapper .recharts-bar-rectangle").first(),
    ).toBeAttached();
    await expect(
      page.locator(".recharts-wrapper"),
      "both charts are drawn on a phone",
    ).toHaveCount(2);
    await shot(page, "compare-movil");
  });
  await dark(page, () => shot(page, "compare-dark"), { reload: false });
});
