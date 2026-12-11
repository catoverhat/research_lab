import {
  dark,
  expect,
  fill,
  go,
  openProject,
  phone,
  post,
  shot,
  test,
  toastShown,
} from "./fixtures";

test("tools project: catalog, evaluations, the 8 criteria and the decision", async ({
  page,
}) => {
  const decision = page.locator('[name="decision"]');
  const decidedOn = page.locator('[name="decided_on"]');
  const summary = page.locator('[aria-label="Resumen de la evaluación"] > div');

  await go(page, "/");
  await openProject(page, "Herramientas");
  await expect(
    page.locator("#recetas"),
    "a tools project has no recipes",
  ).toHaveCount(0);
  await expect(
    page.locator("#hipotesis, #inventario"),
    "a tools project has no hypotheses and no inventory",
  ).toHaveCount(0);
  const rows = page.locator("#evaluaciones tbody tr");
  await expect(rows.first(), "the project lists its tools").toBeVisible();
  const total = await rows.count();
  const chips = page.getByRole("group", { name: "Estado de la herramienta" });
  await expect(chips, "the chips show with their counts").toContainText(
    /Todas\s*\d+/,
  );
  await expect(chips).toContainText(/Sin decidir\s*\d+/);
  await expect(chips).toContainText(/En uso\s*\d+/);
  await shot(page, "tools-project");
  await phone(page, () => shot(page, "tools-project-movil"));
  await dark(page, () => shot(page, "tools-project-dark"));

  // «En uso» filters in the URL, and every row says where.
  await page
    .locator("label")
    .filter({ has: page.getByRole("radio", { name: /^En uso \d+$/ }) })
    .click();
  await expect(page).toHaveURL(/filtro=en-uso(&|$)/);
  await expect(rows.first()).toBeVisible();
  for (const row of await rows.all())
    await expect(row, "every row is in use").toContainText("En uso:");

  // Searching a tool by name keeps it in the list; «Limpiar» brings everything back.
  const name = (await rows.first().locator("a").first().innerText()).trim();
  await page.getByRole("searchbox", { name: "Buscar herramienta" }).fill(name);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page).toHaveURL(/q=/);
  await expect(rows.first()).toContainText(name);
  await page.getByRole("link", { name: "Limpiar" }).click();
  await expect(page).not.toHaveURL(/filtro=|q=/);
  await expect(rows, "«Limpiar» shows every tool again").toHaveCount(total);

  // One row per tool; only an evaluation that is not completed shows its status.
  await page
    .locator("#evaluaciones tbody tr")
    .filter({ hasNotText: /Planificada|Cancelada/ })
    .first()
    .locator("a")
    .first()
    .click();
  await expect(page).toHaveURL(/\/evaluations\/[0-9a-f-]{36}$/);
  await expect(
    page.locator("nav[aria-label='Migas de pan'] a[href$='#evaluaciones']"),
    "the project crumb names the project and the section",
  ).toHaveAttribute(
    "aria-label",
    /^[A-Z]+-\d+, sección Evaluaciones del proyecto$/,
  );
  await expect(
    page.locator("[data-criterion]"),
    "the 8 criteria are listed",
  ).toHaveCount(8);
  await expect(
    page.locator(
      '[aria-label="Resumen de la evaluación"] > div > p:first-child',
    ),
    "the four key figures",
  ).toHaveText(["Recomendación", "Decisión", "Comprobaciones", "Cobertura"]);

  const evaluationUrl = page.url();
  const originalDecision = await decision.inputValue();
  const originalDate = await decidedOn.inputValue();
  const newDecision = originalDecision === "reject" ? "adopt" : "reject";
  const newLabel = { adopt: "Adoptar", reject: "No adoptar" }[newDecision];
  const form = page.locator("form");
  const save = async () => {
    await post(page, () =>
      page.getByRole("button", { name: "Guardar decisión" }).click(),
    );
    await toastShown(page, "Decisión guardada.");
    await page.reload({ waitUntil: "networkidle" });
  };
  // The data is real: put the decision back as it was (blank also clears the date).
  const restore = async () => {
    await go(page, evaluationUrl);
    await fill(form, { decision: originalDecision, decided_on: originalDate });
    await save();
  };
  let restored = false;
  try {
    await fill(form, { decision: newDecision });
    await save();
    await expect(
      summary.nth(1),
      "the saved decision is shown, with its date",
    ).toContainText(new RegExp(`${newLabel}\\s+[0-9]{2}/[0-9]{2}/[0-9]{4}`), {
      useInnerText: true,
    });
    await fill(form, { decision: "" });
    await save();
    await expect(
      summary.nth(1),
      "an evaluation without a decision says «Sin decidir»",
    ).toContainText(/Sin decidir/, { useInnerText: true });
    await restore();
    restored = true;
    await expect(decision, "the original decision is restored").toHaveValue(
      originalDecision,
    );
  } finally {
    if (!restored) await restore();
  }
  await shot(page, "tool-evaluation");
  await phone(page, () => shot(page, "tool-evaluation-movil"));
  await dark(page, () => shot(page, "tool-evaluation-dark"));
});
