import { EMAIL, expect, fill, PASSWORD, test } from "./fixtures";

test("an unauthenticated visit redirects to /login", async ({ page }) => {
  // Not `go`: it ends on /login, where Turnstile keeps the network busy.
  await page.goto("/products");
  await expect(page).toHaveURL("/login");
});

test("a blocked Turnstile script tells how to fix it", async ({ context }) => {
  const blocked = await context.newPage();
  await blocked.route(/challenges\.cloudflare\.com/, (r) => r.abort());
  await blocked.goto("/login");
  await expect(blocked.locator("body")).toContainText(
    "No se pudo cargar la verificación",
    { timeout: 15_000 },
  );
});

test("wrong password shows an error and keeps the email; then the password logs in", async ({
  page,
}) => {
  const token = page.locator('input[name="cf-turnstile-response"]');
  const enter = page.getByRole("button", { name: "Entrar", exact: true });
  await page.goto("/login");
  await expect(token).toHaveValue(/.+/, { timeout: 20_000 });
  await fill(page.locator("form"), { email: EMAIL, password: "wrong" });
  await enter.click();
  await expect(page.locator("body")).toContainText(
    "Email o contraseña incorrectos.",
  );
  await expect(page.locator('[name="email"]')).toHaveValue(EMAIL);

  // A fresh captcha token after the failed attempt.
  await expect(token).toHaveValue(/.+/, { timeout: 20_000 });
  await fill(page.locator("form"), { password: PASSWORD });
  await enter.click();
  await expect(page).toHaveURL("/");
  await expect(page.locator("body")).toContainText("Proyectos");
  await expect(page.locator("body")).toContainText(/chocolate/i);
});
