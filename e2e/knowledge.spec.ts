import {
  confirmDelete,
  dark,
  expect,
  fill,
  go,
  openProject,
  phone,
  post,
  shot,
  test,
} from "./fixtures";

// The data is CON-1 «UX de Research Lab» (research/knowledge-cases/2026-12-07_con-1-ux.sql): 12 questions,
// ten open, the 11th applied without an outcome and the 12th checked. The tests leave it as they found it.
test("knowledge project: the questions, their status filter and a question with its steps", async ({
  page,
}) => {
  const rows = page.locator("#preguntas tbody tr");
  const row = (text: string) => rows.filter({ hasText: text });
  const status = page.locator("h1 [data-slot=badge]");

  await go(page, "/");
  await openProject(page, "Conocimiento");
  await expect(
    page.locator("#recetas, #evaluaciones"),
    "a knowledge project has no recipes or evaluations",
  ).toHaveCount(0);
  await expect(rows, "the project lists its 12 questions").toHaveCount(12);
  await shot(page, "knowledge-project");
  await phone(page, () => shot(page, "knowledge-project-movil"));
  await dark(page, () => shot(page, "knowledge-project-dark"));

  await page.locator("#preguntas select[name=estado]").selectOption("open");
  await expect(page).toHaveURL(/estado=open/);
  await expect(
    rows,
    "the filter «Abierta» leaves the ten open ones",
  ).toHaveCount(10);
  const projectUrl = page.url().replace(/\?.*$/, "");

  // The 12th: checked, with its outcome.
  await go(page, projectUrl);
  await row("¿Contra qué estándares").locator("a").first().click();
  await expect(page).toHaveURL(/\/questions\/[0-9a-f-]{36}$/);
  await expect(
    page.locator("nav[aria-label='Migas de pan'] a[href$='#preguntas']"),
    "the project crumb names the project and the section",
  ).toHaveAttribute("aria-label", /^CON-\d+, sección Preguntas del proyecto$/);
  await expect(status).toHaveText("Comprobada");
  await expect(
    page.locator("section[aria-labelledby=resultado] [name=outcome]"),
  ).toHaveValue("worked");
  await expect(
    page.locator("section[aria-labelledby=conocido] li"),
  ).toHaveCount(7);
  await shot(page, "knowledge-question");
  await phone(page, () => shot(page, "knowledge-question-movil"));
  await dark(page, () => shot(page, "knowledge-question-dark"));

  // The 11th: applied, with statements, options, decision and application, and no outcome yet.
  await go(page, projectUrl);
  await row("¿Cómo deja una web elegir").locator("a").first().click();
  await expect(status).toHaveText("Aplicada");
  await expect(
    page.locator("section[aria-labelledby=conocido] li"),
  ).toHaveCount(6);
  await expect(
    page.locator("section[aria-labelledby=opciones] li"),
  ).toHaveCount(4);
  await expect(
    page.locator("section[aria-labelledby=opciones]").getByText("Elegida"),
  ).toBeVisible();
  await expect(
    page.locator("section[aria-labelledby=decision] [name=decision]"),
  ).toHaveValue(/Dos botones/);
  await expect(
    page.locator("section[aria-labelledby=aplicacion] [name=applied_in]"),
  ).toHaveValue(/27140be/);
  await shot(page, "knowledge-question-applied");

  // An outcome makes it «Comprobada»; deleting it leaves it «Aplicada» (asked first).
  const outcomeForm = page.locator("section[aria-labelledby=resultado] form");
  const removeOutcome = async () => {
    await confirmDelete(
      page,
      page.getByRole("button", { name: "Borrar resultado" }),
      "¿Borrar el resultado?",
    );
    await expect(status).toHaveText("Aplicada");
  };
  try {
    await fill(outcomeForm, {
      outcome: "partial",
      checked_on: "2026-12-30",
      outcome_notes: "Prueba de e2e.",
    });
    await post(page, () =>
      page.getByRole("button", { name: "Guardar resultado" }).click(),
    );
    await expect(outcomeForm).toContainText("Guardado.");
    await page.reload({ waitUntil: "networkidle" });
    await expect(status).toHaveText("Comprobada");
    await removeOutcome();
    await page.reload({ waitUntil: "networkidle" });
    await expect(status).toHaveText("Aplicada");
    await expect(
      page.locator("section[aria-labelledby=resultado] [name=outcome]"),
    ).toHaveValue("");
  } finally {
    if ((await status.innerText()) === "Comprobada") await removeOutcome();
  }

  // An open one (the 9th): a decision makes it «Decidida»; emptying it leaves it «Abierta».
  await go(page, projectUrl);
  await row("¿La escala de agrado").locator("a").first().click();
  await expect(status).toHaveText("Abierta");
  await expect(
    page.locator("section[aria-labelledby=aplicacion]"),
    "the application waits for the decision",
  ).toContainText("Primero va la decisión");
  const decisionForm = page.locator("section[aria-labelledby=decision] form");
  const saveDecision = async () => {
    await post(page, () =>
      page.getByRole("button", { name: "Guardar decisión" }).click(),
    );
    await expect(decisionForm).toContainText("Guardado.");
    await page.reload({ waitUntil: "networkidle" });
  };
  const clearDecision = async () => {
    await fill(decisionForm, {
      chosen_option_id: "",
      decision: "",
      review_on: "",
    });
    await saveDecision();
    await expect(status).toHaveText("Abierta");
  };
  const decisionUrl = page.url();
  try {
    await decisionForm
      .locator("[name=chosen_option_id]")
      .selectOption({ index: 1 });
    await fill(decisionForm, {
      decision: "Prueba de e2e.",
      review_on: "2027-06-01",
    });
    await saveDecision();
    await expect(status).toHaveText("Decidida");
    await expect(
      page.locator("section[aria-labelledby=opciones]").getByText("Elegida"),
    ).toBeVisible();
    await expect(
      page.locator("section[aria-labelledby=aplicacion] form"),
    ).toBeVisible();
    await clearDecision();
    await expect(
      page.locator("section[aria-labelledby=opciones]").getByText("Elegida"),
    ).toHaveCount(0);
  } finally {
    await go(page, decisionUrl);
    if ((await status.innerText()) !== "Abierta") await clearDecision();
  }
});
