import {
  confirmDelete,
  dark,
  expect,
  fill,
  go,
  openDetails,
  phone,
  post,
  shot,
  test,
  toastShown,
  transitionsEnded,
} from "./fixtures";
import type { Page } from "@playwright/test";

const typo = "Smoke Provedor";
const good = "Smoke Proveedor";
const renamed = "Smoke Proveedor B";

const supplierRow = (page: Page, name: string) =>
  page.locator("tbody tr").filter({
    has: page.locator(`input[name="name"][value="${name}"]`),
  });

// The pointer stays where the click was, maybe over a button of the dialog: take it away and wait for the fade-in.
async function dialogSettled(page: Page) {
  await page.mouse.move(0, 0);
  await transitionsEnded(page);
}

// A product with two prices, one with the supplier misspelled, is the only way to make suppliers: the
// prices go with the product when it is deleted, and the suppliers stay without prices.
test("suppliers: rename, reject a duplicate, merge a misspelled one, delete one without prices", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const body = page.locator("body");
  let deleted = false;
  try {
    await go(page, "/products?nuevo=1#nuevo-producto");
    await fill(page.locator("details form"), {
      brand: "Prueba",
      name: "Proveedor smoke",
      package_size: "500",
      unit: "g",
    });
    await page.getByRole("button", { name: "Crear producto" }).click();
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
    const productUrl = page.url();
    const priceForm = page.locator("section form");
    for (const [supplier, price, day] of [
      [good, "10", "2026-11-20"],
      [typo, "12", "2026-11-21"],
    ] as const) {
      await fill(priceForm, { price, supplier, observed_on: day });
      await post(page, () =>
        page.getByRole("button", { name: "Añadir precio" }).click(),
      );
      await expect(body).toContainText(supplier);
    }

    // From Productos, to the screen; it lists both with their prices.
    await go(page, "/products");
    await page.getByRole("link", { name: "Proveedores" }).click();
    await expect(page).toHaveURL(/\/products\/suppliers$/);
    await expect(
      page.locator("nav[aria-label='Migas de pan']"),
      "Productos › Proveedores",
    ).toContainText("Productos");
    await expect(supplierRow(page, good)).toContainText("1");
    await expect(
      supplierRow(page, good).getByRole("button", { name: /^Borrar/ }),
      "a supplier with prices cannot be deleted: it is merged",
    ).toHaveCount(0);
    await shot(page, "suppliers");
    await phone(page, () => shot(page, "suppliers-movil"));
    await dark(page, () => shot(page, "suppliers-dark"));

    // Rename: the good one gets a new name; a name that exists is refused next to the field.
    const goodName = supplierRow(page, good).locator('input[name="name"]');
    await goodName.fill(renamed);
    await post(page, () => goodName.press("Enter"));
    await toastShown(page, "Proveedor renombrado.");
    await go(page, "/products/suppliers");
    await expect(supplierRow(page, renamed)).toHaveCount(1);
    const typoName = supplierRow(page, typo).locator('input[name="name"]');
    await typoName.fill(renamed);
    await post(page, () => typoName.press("Enter"));
    await expect(
      supplierRow(page, typo),
      "a name that exists says what to do",
    ).toContainText("Ya existe un proveedor con ese nombre: únelo con él.");
    await go(page, "/products/suppliers");

    // Merge: the dialog says what will happen and nothing moves until it is confirmed.
    const trigger = supplierRow(page, typo).getByRole("button", {
      name: /^Unir con…/,
    });
    await trigger.click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toHaveAccessibleName(
      `¿Unir «${typo}» con otro proveedor?`,
    );
    await expect(
      page.getByRole("button", { name: "Cancelar" }),
      "the safe answer has the focus",
    ).toBeFocused();
    await dialog
      .getByLabel("Proveedor que se queda")
      .selectOption({ label: `${renamed} (1 precio)` });
    await expect(dialog).toContainText(
      `Su único precio pasará a «${renamed}» y «${typo}» desaparecerá. No se puede deshacer.`,
    );
    await dialogSettled(page);
    await shot(page, "suppliers-merge-dialog");
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(
      supplierRow(page, typo),
      "cancelling moves nothing",
    ).toHaveCount(1);
    await phone(page, async () => {
      await trigger.click();
      await expect(dialog).toBeVisible();
      await dialog
        .getByLabel("Proveedor que se queda")
        .selectOption({ label: `${renamed} (1 precio)` });
      await dialogSettled(page);
      await shot(page, "suppliers-merge-dialog-movil");
      await dialog.getByRole("button", { name: "Cancelar" }).click();
    });
    await trigger.click();
    await dialog
      .getByLabel("Proveedor que se queda")
      .selectOption({ label: `${renamed} (1 precio)` });
    await post(page, () =>
      dialog.getByRole("button", { name: "Unir" }).click(),
    );
    await toastShown(page, `Unidos: 1 precio pasó a «${renamed}».`);
    await expect(
      supplierRow(page, typo),
      "the misspelled one is gone",
    ).toHaveCount(0);
    await expect(supplierRow(page, renamed)).toContainText("2");
    await expect(
      page.locator("main"),
      "the focus does not fall to <body>",
    ).toBeFocused();

    // Both prices now show the right supplier on their product.
    await go(page, productUrl);
    await expect(body).toContainText(renamed);
    await expect(body).not.toContainText(typo);

    // Delete the product (its prices go with it): the supplier is left without prices and can be deleted.
    await openDetails(page, "Editar producto");
    await confirmDelete(
      page,
      page.getByRole("button", { name: "Borrar producto" }),
      /^¿Borrar este producto\?/,
    );
    await expect(page).toHaveURL("/products");
    deleted = true;
    await go(page, "/products/suppliers");
    await expect(supplierRow(page, renamed)).toContainText("0");
    await post(page, () =>
      confirmDelete(
        page,
        supplierRow(page, renamed).getByRole("button", { name: /^Borrar/ }),
        `¿Borrar el proveedor «${renamed}»?`,
      ),
    );
    await expect(supplierRow(page, renamed)).toHaveCount(0);
  } finally {
    if (!deleted) {
      await go(page, "/products?q=proveedor+smoke");
      const link = page.locator("tbody tr a").first();
      if (await link.count()) {
        await link.click();
        await openDetails(page, "Editar producto");
        await confirmDelete(
          page,
          page.getByRole("button", { name: "Borrar producto" }),
          /^¿Borrar/,
        );
        await expect(page).toHaveURL("/products");
      }
    }
    // Whatever supplier of the test is left without prices.
    await go(page, "/products/suppliers");
    for (const name of [typo, good, renamed]) {
      const row = supplierRow(page, name).getByRole("button", {
        name: /^Borrar/,
      });
      if (await row.count())
        await post(page, () =>
          confirmDelete(page, row, /^¿Borrar el proveedor/),
        );
    }
  }
});
