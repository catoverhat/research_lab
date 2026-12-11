import {
  closeToasts,
  confirmDelete,
  dark,
  expect,
  fill,
  go,
  holdNavigation,
  openDetails,
  phone,
  post,
  shot,
  test,
  toastShown,
  transitionsEnded,
} from "./fixtures";
import type { Page } from "@playwright/test";

// A filter chip, clicked as a person does: its radio is visually hidden, the label is what is seen.
const chip = (page: Page, name: RegExp) =>
  page.locator("label").filter({ has: page.getByRole("radio", { name }) });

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
  const noPrice = chip(page, /^Sin precio/);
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
  await noPrice.click();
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
  await expect(
    page.getByRole("radio", { name: /^Todos/ }),
    "...and the filter",
  ).toBeChecked();
});

// The dialog fades in: axe would measure the contrast of a half-transparent button.
const settled = async (page: Page) => {
  // The pointer stays where the click was, maybe over a button of the dialog: take it away and let
  // its hover transition start before waiting for the animations to end.
  await page.mouse.move(0, 0);
  await page.getByRole("alertdialog").evaluate(async (d) => {
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    await Promise.all(
      d.getAnimations({ subtree: true }).map((a) => a.finished),
    );
  });
};

test("the list is dimmed and busy while a filter loads, and the search keeps its focus", async ({
  page,
}) => {
  await go(page, "/products");
  const list = page.locator('[data-slot="pending-list"]');
  const box = page.locator('input[name="q"]');
  await expect(list, "idle: not busy").not.toHaveAttribute("aria-busy");
  await box.focus();
  await box.pressSequentially("a");
  const release = await holdNavigation(page);
  await page.locator('select[name="orden"]').selectOption({ index: 1 });
  await expect(list).toHaveAttribute("aria-busy", "true");
  await expect(
    page.getByRole("status"),
    "the count says it is searching",
  ).toHaveText("Buscando…");
  await expect(box, "typing in the field is not interrupted").toHaveValue("a");
  await transitionsEnded(page);
  await shot(page, "products-pending");
  release();
  await expect(list, "the results arrived").not.toHaveAttribute("aria-busy");
  await expect(page.getByRole("status")).toContainText("productos");
});

test("the dimmed list keeps its contrast in dark mode", async ({ page }) => {
  await go(page, "/products");
  await dark(page, async () => {
    const list = page.locator('[data-slot="pending-list"]');
    const release = await holdNavigation(page);
    await page.locator('select[name="orden"]').selectOption({ index: 1 });
    await expect(list).toHaveAttribute("aria-busy", "true");
    await transitionsEnded(page);
    await shot(page, "products-pending-dark");
    release();
    await expect(list).not.toHaveAttribute("aria-busy");
  });
});

test("«Limpiar» also says it is searching while the list loads", async ({
  page,
}) => {
  await go(page, "/products?q=cacao");
  const list = page.locator('[data-slot="pending-list"]');
  const release = await holdNavigation(page);
  await page.getByRole("link", { name: "Limpiar" }).click();
  await expect(list).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("status")).toHaveText("Buscando…");
  release();
  await expect(list).not.toHaveAttribute("aria-busy");
  await expect(page.getByRole("status")).toContainText("productos");
});

test("a product: create, reject a duplicate, find, price, edit, delete", async ({
  page,
}) => {
  test.setTimeout(150_000);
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
    await expect(
      page.locator("#nuevo-producto summary"),
      "the focus arrives at the form",
    ).toBeFocused();
    await fill(form, {
      brand: "Prueba",
      name: "Azúcar smoke",
      package_size: "1000",
      unit: "g",
      ingredient: "Azúcar smoke",
    });
    await button("Crear producto").click();
    // The action redirected with a key; the page says it and takes the key out of the URL.
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
    const created = page.getByText("Producto creado.");
    await expect(created).toBeVisible();
    await expect(created.locator("..")).toHaveAttribute("aria-live", "polite");
    await shot(page, "notice-created");
    // It belongs to the page it arrived on: leaving and coming back does not show it again.
    await page
      .getByRole("link", { name: "Productos", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/products$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
    await expect(created, "not again on coming back").toHaveCount(0);
    const here = page.url();
    const showNotice = async (name: string) => {
      await go(page, `${here}?aviso=producto-creado`);
      await expect(created).toBeVisible();
      await shot(page, name);
    };
    await phone(page, () => showNotice("notice-created-movil"));
    await dark(page, () => showNotice("notice-created-dark"));
    await page.reload({ waitUntil: "networkidle" });
    await expect(created, "reloading does not repeat it").toHaveCount(0);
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
    await chip(page, /^Sin precio/).click();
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
    // The toast carries the figure; the double click may send twice, so there may be two toasts.
    await toastShown(page, "Precio añadido: RD$99.00");
    await shot(page, "toast-price");
    await closeToasts(page, /^Cerrar: Precio añadido/);
    await expect(
      page.getByRole("dialog", { name: /^Precio añadido/ }),
      "«Cerrar» hides them",
    ).toHaveCount(0);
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

    // a price that is more than double the last one asks first (a typo is likelier)
    await fill(priceForm, { price: "990" });
    await button("Añadir precio").click();
    const jump = page.getByRole("alertdialog");
    await expect(jump).toHaveAccessibleName("¿Guardar RD$990.00?");
    await expect(jump).toContainText(
      /Es más del doble del último precio válido \(RD\$99\.00, del \d{2}\/\d{2}\/\d{4}\)/,
    );
    await expect(
      jump.getByRole("button", { name: "Revisar el precio" }),
      "the safe answer has the focus",
    ).toBeFocused();
    await settled(page);
    await shot(page, "price-jump-dialog");
    await phone(page, async () => {
      await fill(priceForm, { price: "990" });
      await button("Añadir precio").click();
      await expect(jump).toBeVisible();
      await settled(page);
      await shot(page, "price-jump-dialog-movil");
      await jump.getByRole("button", { name: "Revisar el precio" }).click();
    });
    await dark(page, async () => {
      await fill(priceForm, { price: "990" });
      await button("Añadir precio").click();
      await expect(jump).toBeVisible();
      await settled(page);
      await shot(page, "price-jump-dialog-dark");
      await jump.getByRole("button", { name: "Revisar el precio" }).click();
    });
    await fill(priceForm, { price: "990" });
    await button("Añadir precio").click();
    await jump.getByRole("button", { name: "Revisar el precio" }).click();
    await expect(jump).toHaveCount(0);
    await expect(
      priceForm.locator('[name="price"]').first(),
      "«Revisar el precio» gives the focus back to the price",
    ).toBeFocused();
    await expect(priceRows, "nothing was sent").toHaveCount(rowsBefore + 1);
    await button("Añadir precio").click();
    await jump.getByRole("button", { name: "Guardar igual" }).click();
    // Enter in the price while it sends neither asks again nor sends twice.
    await priceForm.locator('[name="price"]').first().press("Enter");
    await toastShown(page, "Precio añadido: RD$990.00");
    await closeToasts(page, /^Cerrar: Precio añadido/);
    await expect(priceRows).toHaveCount(rowsBefore + 2);

    // a wrong price is voided with a reason: it stays in the history and stops counting
    await expect(page.locator("main")).toContainText(
      /Último precio\s*RD\$\s?990[.,]00/,
    );
    const wrong = priceRows.filter({ hasText: /990[.,]00/ });
    await wrong.getByRole("button", { name: /^Anular/ }).click();
    const voiding = page.getByRole("alertdialog");
    await expect(voiding).toHaveAccessibleName(
      /^¿Anular el precio de RD\$990\.00 del \d{2}\/\d{2}\/\d{4}\?$/,
    );
    await expect(voiding).toContainText("No se puede deshacer.");
    await settled(page);
    await shot(page, "void-price-dialog");
    await phone(page, async () => {
      await priceRows
        .filter({ hasText: /990[.,]00/ })
        .getByRole("button", { name: /^Anular/ })
        .click();
      await expect(voiding).toBeVisible();
      await settled(page);
      await shot(page, "void-price-dialog-movil");
      await voiding.getByRole("button", { name: "Cancelar" }).click();
    });
    await dark(page, async () => {
      await priceRows
        .filter({ hasText: /990[.,]00/ })
        .getByRole("button", { name: /^Anular/ })
        .click();
      await expect(voiding).toBeVisible();
      await settled(page);
      await shot(page, "void-price-dialog-dark");
      await voiding.getByRole("button", { name: "Cancelar" }).click();
    });
    await wrong.getByRole("button", { name: /^Anular/ }).click();
    await voiding.getByRole("button", { name: "Cancelar" }).click();
    await wrong.getByRole("button", { name: /^Anular/ }).click();
    await voiding.getByLabel("Motivo").fill("Error de dedo: eran 99");
    await voiding.getByRole("button", { name: "Anular precio" }).click();
    await toastShown(page, "Precio anulado.");
    await closeToasts(page, /^Cerrar: Precio anulado/);
    await expect(wrong).toContainText("Anulado");
    await expect(wrong).toContainText(/Anulado el .*: Error de dedo: eran 99/);
    await expect(
      wrong.getByRole("button", { name: /^Anular/ }),
      "a voided price cannot be voided again",
    ).toHaveCount(0);
    await expect(priceRows, "it stays in the history").toHaveCount(
      rowsBefore + 2,
    );
    await expect(page.locator("main")).toContainText(
      /Último precio\s*RD\$\s?99[.,]00/,
    );
    await shot(page, "product-price-voided");
    await phone(page, () => shot(page, "product-price-voided-movil"));
    await dark(page, () => shot(page, "product-price-voided-dark"));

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
    await toastShown(page, "Producto guardado.");
    await shot(page, "toast-saved");
    // A second save in a row is a second toast (each one is announced and seen)...
    const savedToasts = page.getByRole("dialog", {
      name: "Producto guardado.",
    });
    await post(page, () => button(/^Guardar/).click());
    await expect(savedToasts).toHaveCount(2);
    await closeToasts(page, /^Cerrar: Producto guardado/);
    await expect(savedToasts).toHaveCount(0);
    // ...and «Guardado a las…» stays by the button after they are gone: the fields look the same.
    const savedAt = page.getByText(/^Guardado a las \d{2}:\d{2}$/);
    await expect(savedAt).toBeVisible();
    await shot(page, "saved-at");
    const again = async (name: string) => {
      await post(page, () => button(/^Guardar/).click());
      await toastShown(page, "Producto guardado.");
      await shot(page, name);
    };
    await phone(page, async () => {
      await openDetails(page, "Editar producto");
      await again("toast-saved-movil");
    });
    await dark(page, async () => {
      await openDetails(page, "Editar producto");
      await again("toast-saved-dark");
    });
    // Saved: reloading is not warned about any more.
    const asked: string[] = [];
    page.on("dialog", (d) => asked.push(d.type()));
    await page.reload({ waitUntil: "networkidle" });
    expect(asked, "no warning after saving").not.toContain("beforeunload");
    await expect(page.locator('details [name="notes"]')).toHaveValue(
      "Pendiente: smoke",
    );

    // delete the unused product (and its prices): the dialog says what else goes
    await openDetails(page, "Editar producto");
    await button("Borrar producto").click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "También se borran su historial de precios y su ficha nutricional.",
    );
    await settled(page);
    await shot(page, "delete-product-dialog");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await phone(page, async () => {
      await openDetails(page, "Editar producto");
      await button("Borrar producto").click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await settled(page);
      await shot(page, "delete-product-dialog-movil");
    });
    await page.reload({ waitUntil: "networkidle" });
    await openDetails(page, "Editar producto");
    await confirmDelete(
      page,
      button("Borrar producto"),
      /^¿Borrar este producto\?/,
    );
    await expect(page).toHaveURL("/products");
    deleted = true;
    await expect(body).not.toContainText("Azúcar smoke");
  } finally {
    if (!deleted) {
      await go(page, "/products?q=azucar+smoke");
      if (await rows.count()) {
        await rows.locator("a").first().click();
        await openDetails(page, "Editar producto");
        await confirmDelete(page, button("Borrar producto"), /^¿Borrar/);
        await expect(page).toHaveURL("/products");
      }
    }
    // The supplier typed above stays without prices once its product is gone: delete it too.
    try {
      await go(page, "/products/suppliers");
      const supplier = page
        .locator("tbody tr")
        .filter({
          has: page.locator('input[name="name"][value="Super Smoke"]'),
        })
        .getByRole("button", { name: /^Borrar/ });
      if (await supplier.count())
        await post(page, () =>
          confirmDelete(page, supplier, /^¿Borrar el proveedor/),
        );
    } catch (error) {
      console.error("e2e cleanup failed:", error);
    }
  }
});

test("unsaved notes: leaving asks first; reloading gets the browser's warning", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("dialog", (d) => asked.push(d.type()));
  const notes = page.locator('details [name="notes"]');
  const crumb = page
    .getByRole("navigation", { name: "Migas de pan" })
    .getByRole("link", { name: "Productos" });
  const dialog = page.getByRole("alertdialog");
  const edit = async () => {
    await openDetails(page, "Editar producto");
    await notes.fill(`${await notes.inputValue()} (sin guardar)`);
  };
  await go(page, "/products");
  await page.locator("tbody tr a").first().click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
  const product = page.url();
  await edit();
  await page.reload({ waitUntil: "networkidle" });
  expect(asked, "reloading with changes").toContain("beforeunload");

  await edit();
  const typed = await notes.inputValue();
  await crumb.click();
  await expect(dialog).toHaveAccessibleName("¿Salir sin guardar?");
  await expect(
    dialog.getByRole("button", { name: "Seguir editando" }),
    "the safe answer has the focus",
  ).toBeFocused();
  await settled(page);
  await shot(page, "unsaved-dialog");
  await dialog.getByRole("button", { name: "Seguir editando" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(product);
  await expect(notes, "what was typed is kept").toHaveValue(typed);
  await expect(
    notes,
    "the focus is back in the form, not on the link",
  ).toBeFocused();

  // Signing out asks too, and keeping on editing leaves the session as it was.
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await expect(dialog).toHaveAccessibleName("¿Salir sin guardar?");
  await dialog.getByRole("button", { name: "Seguir editando" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(product);
  await expect(notes).toBeFocused();

  await phone(page, async () => {
    await edit();
    await crumb.click();
    await expect(dialog).toBeVisible();
    await settled(page);
    await shot(page, "unsaved-dialog-movil");
    await dialog.getByRole("button", { name: "Seguir editando" }).click();
  });

  await crumb.click();
  await dialog.getByRole("button", { name: "Salir sin guardar" }).click();
  await expect(page).toHaveURL("/products");
});

test("a product used in a recipe says so instead of offering to delete", async ({
  page,
}) => {
  await go(page, "/products");
  await page.locator("tbody tr a").first().click();
  await openDetails(page, "Editar producto");
  await expect(page.locator("details")).toContainText(
    /No se puede borrar: está en \d+ recetas?\./,
  );
  await expect(
    page.locator("details").getByRole("link", { name: /v\d+$/ }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Borrar producto" }),
  ).toHaveCount(0);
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
