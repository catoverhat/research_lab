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

test("tools project: evaluations, inventory, the 8 criteria and the decision", async ({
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
  await shot(page, "tools-project");
  await phone(page, () => shot(page, "tools-project-movil"));
  await expect(
    page.locator("#evaluaciones tbody tr").first(),
    "the project lists its evaluations",
  ).toBeVisible();
  // The inventory is folded: it is about every repository, not this project.
  await page.locator("#inventario > summary").click();
  await expect(
    page.locator("#inventario tbody tr").first(),
    "the inventory lists what is in use",
  ).toBeVisible();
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
