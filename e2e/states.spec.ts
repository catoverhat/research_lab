import { dark, expect, fill, go, shot, test } from "./fixtures";

// What the browser logs for a request made offline.
const NETWORK_LOG = /Failed to fetch|ERR_INTERNET_DISCONNECTED/;
const NOT_FOUND = "Esto no existe o ya no está";

// The browser logs each expected 404.
test("a missing project says so in Spanish and offers a way out", async ({
  page,
}) => {
  const response = await page.goto(
    "/projects/00000000-0000-0000-0000-000000000000",
    { waitUntil: "networkidle" },
  );
  // With loading.tsx the page streams: the status is 200 and Next adds noindex.
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(NOT_FOUND);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    "noindex",
  );
  await expect(
    page.getByRole("link", { name: "Ir a Proyectos" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ir a Productos" }),
  ).toBeVisible();
  await shot(page, "states-not-found-in-app");
});

// A malformed id is a page that does not exist, not a server error.
for (const path of [
  "/products/nope",
  "/projects/nope",
  "/projects/nope/compare",
  "/projects/00000000-0000-0000-0000-000000000000/experiments/nope",
  "/projects/00000000-0000-0000-0000-000000000000/evaluations/nope",
  "/projects/00000000-0000-0000-0000-000000000000/formulations/nope",
]) {
  test(`a malformed id in ${path} says the page does not exist`, async ({
    page,
  }) => {
    await go(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(NOT_FOUND);
  });
}

test("an unknown URL says so in Spanish and offers a way out", async ({
  page,
  browserErrors,
}) => {
  const response = await page.goto("/esto-no-existe", {
    waitUntil: "networkidle",
  });
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(NOT_FOUND);
  await shot(page, "states-not-found-outside");
  await page.getByRole("link", { name: "Ir a Productos" }).click();
  await expect(page).toHaveURL("/products");
  browserErrors.splice(
    0,
    browserErrors.length,
    ...browserErrors.filter((e) => !e.includes("404")),
  );
});

test("a slow navigation shows the loading skeleton, then the page", async ({
  page,
}) => {
  await go(page, "/");
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  // Hold only the navigation itself, not the prefetch that brings the skeleton.
  await page.route("**/products*", async (route) => {
    const h = route.request().headers();
    if (h.rsc && !h["next-router-prefetch"]) await gate;
    await route.continue();
  });
  await page
    .getByRole("link", { name: "Productos", exact: true })
    .first()
    .click();
  const status = page.getByRole("status").filter({ hasText: "Cargando…" });
  await expect(status).toHaveText("Cargando…");
  await shot(page, "states-loading");
  release();
  await expect(page).toHaveURL("/products");
  await expect(status).toHaveCount(0);
  await expect(page.locator("tbody tr").first()).toBeVisible();
});

test("a form sent without connection says so and keeps what was typed", async ({
  page,
  browserErrors,
}) => {
  await go(page, "/products");
  // A product of the local dataset that no test creates or deletes (not «the first one»: another file adds and removes products).
  await page
    .getByRole("link", { name: /^Maicena Duryea/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
  await page.waitForLoadState("networkidle");
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  const priceForm = page.locator("section form");
  // The product's current price, so the form does not stop to ask about a jump (double or half).
  const current = (await page.locator("main").innerText()).match(
    /Último precio\s*RD\$\s?([\d,]+(?:\.\d+)?)/,
  );
  const price = current?.[1]?.replaceAll(",", "") ?? "77.70";
  await fill(priceForm, { price, supplier: "Super Offline" });
  expect(browserErrors).toEqual([]);
  await page.context().setOffline(true);
  try {
    await priceForm.getByRole("button", { name: "Añadir precio" }).click();
    const alert = priceForm.getByRole("alert");
    await expect(alert).toContainText("no hay conexión");
    await expect(alert).toContainText("Lo que llenaste sigue aquí");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(priceForm.locator('[name="price"]')).toHaveValue(price);
    await expect(priceForm.locator('[name="supplier"]')).toHaveValue(
      "Super Offline",
    );
    await shot(page, "states-offline");
    // Not `phone`: it reloads the page, and offline the reload would lose the form.
    const desktop = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 844 });
    await shot(page, "states-offline-movil");
    if (desktop) await page.setViewportSize(desktop);
    await dark(
      page,
      async () => {
        await shot(page, "states-offline-dark");
      },
      { reload: false },
    );
  } finally {
    await page.context().setOffline(false);
  }
  // The failed fetch is logged by the browser.
  browserErrors.splice(
    0,
    browserErrors.length,
    ...browserErrors.filter((e) => !NETWORK_LOG.test(e)),
  );
});

test("a form with a field to fix says what to do next to it, sends nothing and takes the focus there", async ({
  page,
}) => {
  const posts: string[] = [];
  page.on("request", (r) => r.method() === "POST" && posts.push(r.url()));
  // «Más del doble» has a dialog of its own: an empty price must not reach it.
  await go(page, "/products");
  // A product of the local dataset that no test creates or deletes (not «the first one»: another file adds and removes products).
  await page
    .getByRole("link", { name: /^Maicena Duryea/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
  await page.waitForLoadState("networkidle");
  const priceForm = page.locator("section form");
  const price = priceForm.locator('[name="price"]');
  await priceForm.getByRole("button", { name: "Añadir precio" }).click();
  await expect(priceForm).toContainText("Escribe un número.");
  await expect(price).toHaveAttribute("aria-invalid", "true");
  await expect(price).toHaveAccessibleDescription("Escribe un número.");
  await expect(price).toBeFocused();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect(posts, "nothing was sent").toEqual([]);
  // Offline too: the field to fix comes before the connection.
  await page.context().setOffline(true);
  try {
    await priceForm.getByRole("button", { name: "Añadir precio" }).click();
    await expect(priceForm).toContainText("Escribe un número.");
    await expect(priceForm.getByRole("alert")).toHaveCount(0);
  } finally {
    await page.context().setOffline(false);
  }
  await shot(page, "form-client-error");
  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "form-client-error-movil");
  if (desktop) await page.setViewportSize(desktop);
  await dark(
    page,
    async () => {
      await shot(page, "form-client-error-dark");
    },
    { reload: false },
  );
  // Typing fixes it: the message goes as the value becomes valid.
  await price.fill("5");
  await expect(priceForm).not.toContainText("Escribe un número.");
  await expect(price).not.toHaveAttribute("aria-invalid", "true");

  // «Greater than 0» is checked before sending too (the database and the server also require it).
  await go(page, "/products?nuevo=1#nuevo-producto");
  const form = page.locator("details form");
  await fill(form, { brand: "Prueba", name: "Sin envase", package_size: "0" });
  await form.getByRole("button", { name: "Crear producto" }).click();
  await expect(form).toContainText("Escribe un número mayor que 0.");
  await expect(form.locator('[name="package_size"]')).toBeFocused();
  expect(posts, "still nothing sent").toEqual([]);
});
