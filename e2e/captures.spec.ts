import {
  confirmDelete,
  dark,
  expect,
  go,
  phone,
  post,
  shot,
  test,
} from "./fixtures";

// A photo the size of a phone's (3000 × 4000 px, with texture so it weighs like one), made in the browser.
async function phonePhoto(page: import("@playwright/test").Page) {
  const base64 = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(3000, 4000);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no 2d context");
    const image = context.createImageData(3000, 4000);
    for (let i = 0; i < image.data.length; i += 4) {
      const y = i / 4 / 3000;
      image.data[i] = 120 + Math.random() * 60;
      image.data[i + 1] = (y / 4000) * 200 + Math.random() * 40;
      image.data[i + 2] = 90 + Math.random() * 30;
      image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 0.95,
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  });
  return {
    name: "etiqueta.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(base64, "base64"),
  };
}

test("a capture: photos reduced in the browser, saved, listed, then deleted with its photos", async ({
  page,
}) => {
  test.setTimeout(90_000);
  try {
    await go(page, "/products");
    await page.getByRole("link", { name: "Capturar", exact: true }).click();
    await expect(page).toHaveURL("/products/capture");
    await expect(page.locator("h1")).toHaveText("Capturar producto");
    await shot(page, "capture");
    await phone(page, () => shot(page, "capture-movil"));
    await dark(page, () => shot(page, "capture-dark"));

    const save = page.getByRole("button", { name: /^Guardar captura/ });
    const main = page.locator("main");
    await expect(save, "nothing to save without a photo").toBeDisabled();
    await expect(save).toHaveAccessibleDescription("Falta una foto");

    // Two ways in per slot: Chrome on Android 14+ offers no camera for a plain image input.
    await expect(
      page.getByLabel("Cámara, foto 1"),
      "the camera button opens the rear camera",
    ).toHaveAttribute("capture", "environment");
    await expect(page.getByLabel("Galería, foto 1")).not.toHaveAttribute(
      "capture",
    );

    // Choosing a photo uploads nothing: it is reduced and shown with its weight.
    const photo = await phonePhoto(page);
    await page.getByLabel("Galería, foto 1").setInputFiles(photo);
    const weight = page.getByText(/^[\d,.]+ (KB|MB)$/);
    await expect(weight, "reduced, with its weight").toBeVisible();
    await expect(page.getByText(/Sin reducir/)).toHaveCount(0);
    await expect(page.getByText(/^Se subirán/)).toBeVisible();
    await page.getByRole("button", { name: "Quitar foto 1" }).click();
    await expect(page.getByLabel("Cámara, foto 1")).toBeAttached();
    await page.getByLabel("Cámara, foto 1").setInputFiles(photo);
    await expect(page.getByLabel("Cambiar foto 1")).toBeAttached();
    await page.locator('input[name="name"]').fill("Captura smoke");
    await page.locator('input[name="notes"]').fill("Prueba de la e2e");
    await shot(page, "capture-with-photo");

    // A photo that was not saved is lost on leaving: the page asks first.
    const dialog = page.getByRole("alertdialog");
    await page
      .getByRole("link", { name: "Productos", exact: true })
      .first()
      .click();
    await expect(dialog).toHaveAccessibleName("¿Salir sin guardar?");
    await dialog.getByRole("button", { name: "Seguir editando" }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL("/products/capture");

    await save.click();
    await expect(
      main.getByText("Guardado como Captura smoke"),
      "named as it was saved, with the focus on the message",
    ).toBeFocused();
    await shot(page, "capture-saved");

    // The list shows it pending, with the photo that reached the bucket.
    await page.getByRole("link", { name: "Ver capturas" }).click();
    await expect(page).toHaveURL("/products/captures");
    const row = page.locator("tbody tr", { hasText: "Captura smoke" });
    await expect(row).toContainText("Pendiente");
    await expect(row).toContainText("1 foto");
    await shot(page, "captures");
    await phone(page, () => shot(page, "captures-movil"));
    await dark(page, () => shot(page, "captures-dark"));

    // Productos says something is waiting.
    await go(page, "/products");
    const notice = page.locator("main .card", {
      hasText: "Capturas por revisar",
    });
    await expect(notice).toContainText(/pendiente/);
    await shot(page, "products-capture-notice");
    await notice.getByRole("link", { name: "Revisar capturas" }).click();
    await expect(page).toHaveURL("/products/captures");

    // Deleted with its photos, after asking. Cancelar and Esc leave the data as it was.
    const trigger = row.getByRole("button", { name: /^Borrar/ });
    const cancel = dialog.getByRole("button", { name: "Cancelar" });
    const ask = async () => {
      await trigger.click();
      await expect(dialog).toBeVisible();
      // A shot in the middle of the 200 ms fade would blend the colors axe measures.
      await expect(dialog).toHaveCSS("opacity", "1");
      await page.waitForFunction(() => document.getAnimations().length === 0);
    };
    await ask();
    await expect(dialog).toContainText("Captura smoke");
    await expect(cancel, "the safe answer has the focus").toBeFocused();
    await shot(page, "delete-dialog");
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(trigger, "the focus goes back to the button").toBeFocused();
    await ask();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(row, "Esc did not delete").toHaveCount(1);
    await phone(page, async () => {
      await ask();
      await shot(page, "delete-dialog-movil");
      await cancel.click();
    });
    await dark(page, async () => {
      await ask();
      await shot(page, "delete-dialog-dark");
      await cancel.click();
    });
    await expect(row, "Cancelar did not delete").toHaveCount(1);
    await confirmDelete(page, trigger, /Captura smoke/);
    await expect(row).toHaveCount(0);
  } finally {
    // A failure before the delete step leaves the capture behind: remove whatever is left of it.
    try {
      await go(page, "/products/captures");
      const left = page
        .locator("tbody tr", { hasText: "Captura smoke" })
        .first()
        .getByRole("button", { name: /^Borrar/ });
      while (await left.count())
        await post(page, () => confirmDelete(page, left, /Captura smoke/));
    } catch (error) {
      console.error("e2e cleanup failed:", error);
    }
  }
});

test("a capture sent without connection says so and keeps its photo", async ({
  page,
  browserErrors,
}) => {
  await go(page, "/products/capture");
  await page
    .getByLabel("Galería, foto 1")
    .setInputFiles(await phonePhoto(page));
  await expect(page.getByLabel("Cambiar foto 1")).toBeAttached();
  await expect(page.getByText(/^[\d,.]+ (KB|MB)$/)).toBeVisible();
  expect(browserErrors).toEqual([]);
  await page.context().setOffline(true);
  try {
    await page.getByRole("button", { name: /^Guardar captura/ }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "no hay conexión" }),
    ).toContainText("Lo que llenaste sigue aquí");
    await expect(page).toHaveURL("/products/capture");
    await expect(page.getByLabel("Cambiar foto 1")).toBeAttached();
  } finally {
    await page.context().setOffline(false);
  }
  // Nothing was created offline; remove the photo so the leave guard does not ask in the next test.
  await page.getByRole("button", { name: "Quitar foto 1" }).click();
  await expect(page.getByLabel("Cámara, foto 1")).toBeAttached();
  // The failed fetch is logged by the browser.
  browserErrors.splice(
    0,
    browserErrors.length,
    ...browserErrors.filter(
      (e) => !/Failed to fetch|ERR_INTERNET_DISCONNECTED/.test(e),
    ),
  );
});
