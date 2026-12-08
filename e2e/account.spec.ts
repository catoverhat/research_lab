import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import {
  expect,
  fill,
  go,
  login,
  phone,
  post,
  test,
  toastShown,
} from "./fixtures";

// Its own user: signing out revokes every session of a user, and the name and the passkeys
// would otherwise change the user that the other files run with, in parallel.
const EMAIL = "e2e-cuenta@research-lab.test";
const PASSWORD = "local-dev-password";

async function adminClient() {
  // `supabase status` may print notices before the JSON.
  const out = execSync("pnpm exec supabase status -o json", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const status = JSON.parse(out.slice(out.indexOf("{")));
  return createClient(status.API_URL, status.SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function deleteUser(admin: Awaited<ReturnType<typeof adminClient>>) {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = data.users.find((u) => u.email === EMAIL);
  if (user) await admin.auth.admin.deleteUser(user.id);
}

test.beforeAll(async () => {
  const admin = await adminClient();
  await deleteUser(admin);
  const { error } = await admin.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
  });
  expect(error, "the account user is created").toBeNull();
});

test.afterAll(async () => {
  await deleteUser(await adminClient());
});

test("passkey: register, sign out, sign in with it, delete", async ({
  page,
  dialogs,
}) => {
  const body = page.locator("body");
  const account = page.locator('a[href="/account"]');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
    },
  });

  await login(page, EMAIL, PASSWORD);
  await account.click();
  await expect(body).toContainText("Aún no tienes passkeys.");
  await page.getByRole("button", { name: /^Añadir passkey/ }).click();
  await expect(page.locator("tbody tr"), "the passkey is listed").toHaveCount(
    1,
    { timeout: 15_000 },
  );

  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await expect(page).toHaveURL("/login");
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(
    /.+/,
    { timeout: 20_000 },
  );
  await page.getByRole("button", { name: /^Entrar con passkey/ }).click();
  await expect(page).toHaveURL("/");
  await expect(body).toContainText("Proyectos");

  await account.click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: /^Borrar/ }).click();
  await expect(body).toContainText("Aún no tienes passkeys.");
  expect(
    dialogs.some((m) =>
      /^¿Borrar la passkey .*creada el .+ Ya no podrás entrar con ella\.$/.test(
        m,
      ),
    ),
    "deleting a passkey asks first",
  ).toBe(true);
});

test("a name in Cuenta is saved; blank clears it", async ({ page }) => {
  await login(page, EMAIL, PASSWORD);
  await go(page, "/account");
  for (const name of ["Persona e2e", ""]) {
    await fill(page.locator("form"), { name });
    await post(page, () =>
      page.getByRole("button", { name: "Guardar nombre" }).click(),
    );
    await toastShown(page, "Nombre guardado.");
    await page.reload({ waitUntil: "networkidle" });
    await expect(
      page.locator('form [name="name"]'),
      "the saved name is shown after a reload",
    ).toHaveValue(name);
  }
});

test("phone menu: sign out", async ({ page }) => {
  await login(page, EMAIL, PASSWORD);
  await go(page, "/account");
  await phone(page, async () => {
    await page.click('button[aria-label="Menú"]');
    await page.click("#menu-movil button[type=submit]");
    await expect(page).toHaveURL("/login");
  });
});
