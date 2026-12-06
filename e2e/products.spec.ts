import {
  dark,
  expect,
  fill,
  go,
  openDetails,
  phone,
  post,
  shot,
  test,
} from "./fixtures";

test("the list shows imported products with their latest price", async ({
  page,
}) => {
  await go(page, "/products");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const body = page.locator("body");
  await expect(body).toContainText(/RD\$/);
  await expect(body, "dates as dd/mm/yyyy").toContainText(
    /\d{2}\/\d{2}\/\d{4}/,
  );
  await expect(page.locator("nav a[aria-current=page]").first()).toHaveText(
    "Productos",
  );
  await expect(
    page.locator('a[href="#main"]').first(),
    "skip link to the content",
  ).toBeAttached();
  await shot(page, "products");
  await phone(page, () => shot(page, "products-movil"));
  await dark(page, () => shot(page, "products-dark"));

  const cells = await page.locator("tbody tr td:nth-child(2)").allInnerTexts();
  const runs = cells
    .map((c) => c.trim())
    .filter((v, i, all) => v !== all[i - 1]);
  expect(new Set(runs).size, "products of one ingredient sit together").toBe(
    runs.length,
  );
});

test("the field's button or Enter searches; a filter applies when chosen", async ({
  page,
}) => {
  await go(page, "/products");
  const rows = page.locator("tbody tr");
  const allProducts = await rows.count();
  const box = page.locator('input[name="q"]');
  const filter = page.locator('select[name="filtro"]');
  const clear = page.locator('button[aria-label="Borrar la búsqueda"]');
  const param = (key: string) => new URL(page.url()).searchParams.get(key);
  const inUrl = (key: string, value: string) =>
    expect(page).toHaveURL((u) => (u.searchParams.get(key) ?? "") === value);

  await box.pressSequentially("fecula");
  // Longer than the 300 ms a field without a button waits before searching: this proves an absence.
  await page.waitForTimeout(800);
  expect(param("q"), "with a search button, typing alone does not search").toBe(
    null,
  );
  await page.click('search button[aria-label="Buscar"]');
  await inUrl("q", "fecula");
  await expect(rows).toHaveCount(1);
  await clear.click();
  await inUrl("q", "");
  await expect(rows).toHaveCount(allProducts);
  await expect(box, "× empties the field...").toHaveValue("");
  await expect(box, "...and leaves the focus in it").toBeFocused();
  await box.pressSequentially("fecula");
  await box.press("Enter");
  await inUrl("q", "fecula");
  await expect(rows).toHaveCount(1);
  await filter.selectOption("sin-precio");
  await expect(page.locator("body")).toContainText("Ningún producto coincide");
  expect(param("filtro"), "choosing a filter applies it").toBe("sin-precio");
  // × searches again without the text but keeps the filter; then some text typed and not searched.
  await clear.click();
  await inUrl("q", "");
  await box.pressSequentially("xyz");
  await page.click('main p a[href="/products"]');
  await expect(page).toHaveURL((u) => !u.search.includes("filtro"));
  await expect(rows).toHaveCount(allProducts);
  await expect(
    box,
    "«Limpiar» empties the search (even text not searched)...",
  ).toHaveValue("");
  await expect(filter, "...and the filter").toHaveValue("");
});

test("a product: create, reject a duplicate, find, price, edit, delete", async ({
  page,
  dialogs,
}) => {
  test.setTimeout(90_000);
  const body = page.locator("body");
  const rows = page.locator("tbody tr");
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  const form = page.locator("details form");
  const priceForm = page.locator("section form");
  let deleted = false;
  try {
    // create a product with a new ingredient
    await go(page, "/products");
    await expect(
      page.locator('main a[href="/products?nuevo=1#nuevo-producto"]'),
    ).toBeAttached();
    await go(page, "/products?nuevo=1#nuevo-producto");
    await expect(
      page.locator("#nuevo-producto"),
      "«Nuevo producto» at the top opens the form",
    ).toHaveJSProperty("open", true);
    await fill(form, {
      brand: "Prueba",
      name: "Azúcar smoke",
      package_size: "1000",
      unit: "g",
      ingredient: "Azúcar smoke",
    });
    await button("Crear producto").click();
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
    await expect(body).toContainText(/Prueba Azúcar smoke 1,000\sg/);

    // a duplicate is rejected with a message
    const productUrl = page.url();
    await go(page, "/products");
    await openDetails(page, "Nuevo producto");
    await fill(form, {
      brand: "Prueba",
      name: "Azúcar smoke",
      package_size: "1000",
      unit: "g",
    });
    await button("Crear producto").click();
    await expect(body).toContainText("Ya existe un registro con esos datos.");

    // find it without accents, filter it, open its price form
    await go(page, "/products?q=azucar+SMOKE");
    await expect(rows).toHaveCount(1);
    await expect(body).toContainText(/Sin precio/);
    await page.locator('select[name="filtro"]').selectOption("sin-precio");
    await expect(page).toHaveURL(
      (u) => u.searchParams.get("filtro") === "sin-precio",
    );
    expect(
      new URL(page.url()).searchParams.get("q"),
      "a price filter keeps the search",
    ).toBe("azucar SMOKE");
    await expect(rows).toHaveCount(1);
    await shot(page, "products-search");
    await phone(page, () => shot(page, "products-search-movil"));
    await page.click('tbody a[href$="#anadir-precio"]');
    await expect(page).toHaveURL(`${productUrl}#anadir-precio`);

    // add a price with a new supplier
    await fill(priceForm, {
      price: "125.50",
      supplier: "Super Smoke",
      notes: "Observación: smoke test",
      // An earlier day, so the second price (today) makes a trend for the chart.
      observed_on: "2026-11-20",
    });
    await button("Añadir precio").click();
    await expect(body).toContainText("Super Smoke");
    await expect(body).toContainText(/RD\$\s?125[.,]50/);
    await expect(body, "unit cost per g from v_price_history").toContainText(
      /0[.,]1255/,
    );
    await expect(
      priceForm.locator('[name="price"]').first(),
      "form resets after adding",
    ).toHaveValue("");

    // a double-click on Añadir precio records one price
    const priceRows = page.locator("section tbody tr");
    const rowsBefore = await priceRows.count();
    await fill(priceForm, { price: "99" });
    await button("Añadir precio").dblclick();
    await expect(priceRows).toHaveCount(rowsBefore + 1);
    // A second price would arrive after the first: let the requests end before counting again.
    await page.waitForLoadState("networkidle");
    await page.reload({ waitUntil: "networkidle" });
    await expect(priceRows, "exactly one new price").toHaveCount(
      rowsBefore + 1,
    );
    await expect(
      page.locator("section .recharts-surface").first(),
    ).toBeAttached();
    await shot(page, "product-price-history");
    await phone(page, () => shot(page, "product-price-history-movil"));
    await dark(page, () => shot(page, "product-price-history-dark"));
    await expect(page.locator("main")).toContainText(
      /Último precio\s*RD\$\s?99[.,]00/,
    );

    // the whole history by default; a range scopes the chart and the table
    const ranges = page.getByRole("navigation", { name: "Rango de fechas" });
    await expect(ranges.locator("[aria-current=true]")).toHaveText("Todo");
    await ranges.getByRole("link", { name: "1 mes" }).click();
    await expect(page).toHaveURL(
      (u) => u.searchParams.get("rango") === "1-mes",
    );
    await expect(ranges.locator("[aria-current=true]")).toHaveText("1 mes");
    await expect(
      priceRows,
      "today's price is always in the last month",
    ).not.toHaveCount(0);

    // the list filters by the age of the latest price (today's here)
    await go(page, "/products?q=azucar+smoke&filtro=7-dias");
    await expect(rows).toHaveCount(1);
    await go(page, "/products?q=azucar+smoke&filtro=mas-30-dias");
    await expect(rows).toHaveCount(0);
    await expect(body).toContainText(/Ningún producto coincide/);
    await go(page, productUrl);

    // edit product notes
    await openDetails(page, "Editar producto");
    await expect(
      page.locator("details input[name=package_size]:not([type=hidden])"),
      "size is fixed once the product has prices",
    ).toHaveCount(0);
    await expect(body).toContainText(/No se cambia porque ya tiene precios/);
    await fill(form, { notes: "Pendiente: smoke" });
    await post(page, () => button(/^Guardar/).click());
    await expect(body).toContainText("Guardado.");
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator('details [name="notes"]')).toHaveValue(
      "Pendiente: smoke",
    );

    // delete the unused product (and its prices)
    await openDetails(page, "Editar producto");
    await button("Borrar producto").click();
    await expect(page).toHaveURL("/products");
    deleted = true;
    await expect(body).not.toContainText("Azúcar smoke");
    expect(
      dialogs.some((m) => /^¿Borrar este producto\?/.test(m)),
      "deleting a product asks first",
    ).toBe(true);
  } finally {
    if (!deleted) {
      await go(page, "/products?q=azucar+smoke");
      if (await rows.count()) {
        await rows.locator("a").first().click();
        await openDetails(page, "Editar producto");
        await button("Borrar producto").click();
        await expect(page).toHaveURL("/products");
      }
    }
  }
});

test("a product used in a recipe cannot be deleted", async ({ page }) => {
  await go(page, "/products");
  await page.locator("tbody tr a").first().click();
  await openDetails(page, "Editar producto");
  await page.getByRole("button", { name: "Borrar producto" }).click();
  await expect(page.locator("body")).toContainText(
    "No se puede borrar: otros registros dependen de este.",
  );
});

test("phone menu: opens, follows a link and closes", async ({ page }) => {
  await go(page, "/");
  await phone(page, async () => {
    const menuButton = page.locator('button[aria-label="Menú"]');
    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    // An open menu covers the page on purpose.
    await shot(page, "menu-movil", { waive: ["text-occlusion"] });
    await page.click('#menu-movil a[href="/products"]');
    await expect(page).toHaveURL("/products");
    await expect(
      page.locator("#menu-movil"),
      "the menu closes after following a link",
    ).toHaveCount(0);
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });
});
