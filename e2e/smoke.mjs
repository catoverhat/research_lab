// End-to-end test of the Research Lab UI, in a real browser with a virtual passkey authenticator.
// Needs: the local stack with the chocolate data imported, the app on http://localhost:3000
// (pnpm build && pnpm start), and the local test user. See README, "Prueba de punta a punta".
// It cleans up after itself, except one commercial source per run (sources outlive their prices).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import axe from "axe-core";
import puppeteer from "puppeteer-core";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const EMAIL = process.env.E2E_EMAIL ?? "local@research-lab.test";
const PASSWORD = process.env.E2E_PASSWORD ?? "local-dev-password";
const browserPath =
  process.env.E2E_BROWSER ??
  [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
assert.ok(browserPath, "no Chromium browser found: set E2E_BROWSER");

// puppeteer.launch() fails with Edge on this Windows setup, so start the browser ourselves on a
// free debugging port (it writes the port to DevToolsActivePort) and connect to it.
const profile = mkdtempSync(join(tmpdir(), "research-lab-e2e-"));
const chromium = spawn(
  browserPath,
  [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);
let browser;
for (let i = 0; i < 80 && !browser; i++) {
  await new Promise((r) => setTimeout(r, 250));
  const portFile = join(profile, "DevToolsActivePort");
  if (!existsSync(portFile)) continue;
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  browser = await puppeteer
    .connect({ browserURL: `http://127.0.0.1:${port}` })
    .catch(() => undefined);
}
assert.ok(browser, `could not connect to ${browserPath}`);
process.on("exit", () => {
  chromium.kill();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
});
process.on("uncaughtException", async (e) => {
  console.error(e);
  await browser.close().catch(() => {});
  process.exit(1);
});
const page = await browser.newPage();
const problems = [];
page.on(
  "console",
  (m) => m.type() === "error" && problems.push(`console: ${m.text()}`),
);
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
// Every confirmation is accepted and kept: at the end, each kind of delete must have asked first.
const dialogs = [];
page.on("dialog", (d) => {
  dialogs.push(d.message());
  d.accept();
});

const cdp = await page.createCDPSession();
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

const step = (name) => console.log(`- ${name}`);
// Checks the screen against the accessibility target (WCAG 2.2 AA, defined in docs/design/DESIGN.md "Accessibility").
// No axe rule is turned off. The violations are collected and the last step asserts there are none.
const a11yViolations = [];
const a11y = async (name) => {
  // evaluate, not addScriptTag: the app's CSP could block an inline script.
  if (!(await page.evaluate(() => !!window.axe)))
    await page.evaluate(axe.source);
  const { violations } = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    }),
  );
  for (const v of violations)
    a11yViolations.push({
      screen: name,
      rule: v.id,
      impact: v.impact,
      criteria: v.tags.filter((t) => /^wcag\d{3,}$/.test(t)),
      selectors: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    });
};
// Every captured screen is checked for accessibility; E2E_SCREENSHOTS=<dir> also saves it as a full-page screenshot.
// Desktop shots are taken at 1280px wide (a phone() shot keeps its 390px); the viewport is restored after.
const screenshot = async (name) => {
  const viewport = page.viewport() ?? { width: 800, height: 600 };
  const widen = viewport.width > 500;
  if (widen) await page.setViewport({ width: 1280, height: 900 });
  try {
    await a11y(name);
    if (process.env.E2E_SCREENSHOTS) {
      await page.screenshot({
        path: join(process.env.E2E_SCREENSHOTS, `${name}.png`),
        fullPage: true,
      });
    }
  } finally {
    if (widen) await page.setViewport(viewport);
  }
};
// Loads the page at phone width (390px) as a phone would, checks nothing scrolls sideways, runs fn,
// then reloads at the previous size: card tables, the phone chart geometry.
const phone = async (fn) => {
  const viewport = page.viewport() ?? { width: 800, height: 600 };
  await page.setViewport({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle0" });
  try {
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    assert.equal(
      overflow,
      0,
      `no sideways scroll on a phone: ${new URL(page.url()).pathname}`,
    );
    // Content wider than its own box is clipped by an ancestor without making the page scroll.
    // Scrollable boxes (overflow auto or scroll) and content inside a visually hidden box (sr-only:
    // a 1px box that clips) are allowed.
    const clipped = await page.evaluate(() => {
      const inHiddenBox = (el) => {
        for (let a = el; a && a !== document.body; a = a.parentElement) {
          if (
            getComputedStyle(a).overflowX !== "visible" &&
            a.getBoundingClientRect().width <= 1
          )
            return true;
        }
        return false;
      };
      return [...document.querySelectorAll("main *")]
        .filter(
          (el) =>
            !["INPUT", "SELECT", "TEXTAREA", "OPTION"].includes(el.tagName),
        )
        .filter(
          (el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1,
        )
        .filter(
          (el) =>
            getComputedStyle(el).overflowX === "visible" && !inHiddenBox(el),
        )
        .slice(0, 3)
        .map(
          (el) =>
            `<${el.tagName.toLowerCase()}> ${(el.textContent ?? "").trim().slice(0, 60)}`,
        );
    });
    assert.deepEqual(
      clipped,
      [],
      `no clipped content on a phone: ${new URL(page.url()).pathname}`,
    );
    await fn();
  } finally {
    await page.setViewport(viewport);
    await page.reload({ waitUntil: "networkidle0" });
  }
};
// Screenshots right after a theme switch wait for the 100ms color transitions to end.
const settled = () =>
  page.waitForFunction(() => document.getAnimations().length === 0);
const toggle = 'button[aria-label="Cambiar entre modo claro y oscuro"]';
const isDark = () =>
  page.evaluate(() => document.documentElement.classList.contains("dark"));
const text = () => page.evaluate(() => document.body.innerText);
const waitText = (t, timeout = 15000) =>
  page.waitForFunction(
    (t) => document.body.innerText.includes(t),
    { timeout },
    t,
  );
const post = (fn) =>
  Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === "POST" && r.url().startsWith(BASE),
    ),
    fn(),
  ]);
const nav = (fn) =>
  Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), fn()]);
const turnstile = () =>
  page.waitForFunction(
    () => document.querySelector('input[name="cf-turnstile-response"]')?.value,
    { timeout: 20000 },
  );
// Fill an input/textarea/select found by name inside a container selector; a radio group picks its value.
async function fill(scope, values) {
  for (const [name, value] of Object.entries(values)) {
    const el = await page.$(`${scope} [name="${name}"]`);
    assert.ok(el, `field ${name} in ${scope}`);
    const [tag, type] = await el.evaluate((e) => [e.tagName, e.type]);
    if (tag === "SELECT") await el.select(value);
    else if (type === "radio") {
      const option = await page.$(
        `${scope} [name="${name}"][value="${value}"]`,
      );
      assert.ok(option, `option ${value} of ${name} in ${scope}`);
      await option.click();
    } else {
      await el.evaluate((e) => (e.value = ""));
      await el.type(value);
    }
  }
}
// Opens a <details> by its summary text; leaves it open if it already is (a click would close it).
async function openDetails(summaryText) {
  const handle = await page.evaluateHandle(
    (t) =>
      [...document.querySelectorAll("summary")].find((s) =>
        s.textContent.includes(t),
      ),
    summaryText,
  );
  if (!(await handle.evaluate((s) => s.parentElement.open)))
    await handle.click();
}
async function clickButton(label) {
  const handle = await page.evaluateHandle(
    (t) =>
      [...document.querySelectorAll("button")].find(
        (b) => b.textContent.trim().startsWith(t) && !b.disabled,
      ),
    label,
  );
  assert.ok(await handle.evaluate((b) => !!b), `button ${label}`);
  await handle.click();
}

// --- Auth: redirect, wrong password, password login ---------------------------------------
step("unauthenticated visit redirects to /login");
await page.goto(`${BASE}/products`, { waitUntil: "networkidle0" });
assert.equal(new URL(page.url()).pathname, "/login");

step("a blocked Turnstile script tells how to fix it");
const blocked = await browser.newPage();
await blocked.setRequestInterception(true);
blocked.on("request", (r) =>
  r.url().includes("challenges.cloudflare.com") ? r.abort() : r.continue(),
);
await blocked.goto(`${BASE}/login`, { waitUntil: "networkidle0" });
await blocked.waitForFunction(
  () => document.body.innerText.includes("No se pudo cargar la verificación"),
  {
    timeout: 15000,
  },
);
await blocked.close();

step("wrong password shows an error and keeps the email");
await turnstile();
await fill("form", { email: EMAIL, password: "wrong" });
await clickButton("Entrar");
await waitText("Email o contraseña incorrectos.");
assert.equal(await page.$eval('[name="email"]', (e) => e.value), EMAIL);

step("password login (fresh captcha token after the failed attempt)");
await page.waitForFunction(
  () => document.querySelector('input[name="cf-turnstile-response"]')?.value,
  { timeout: 20000 },
);
await fill("form", { password: PASSWORD });
await nav(() => clickButton("Entrar"));
assert.equal(new URL(page.url()).pathname, "/");
await waitText("Proyectos");
assert.match(await text(), /chocolate/i);

// --- Products and prices -----------------------------------------------------------------
step("product list shows imported products with latest price");
await nav(() => page.click('a[href="/products"]'));
const productRows = await page.$$eval("tbody tr", (r) => r.length);
assert.ok(productRows > 0, "the imported products are listed");
assert.match(await text(), /RD\$/);
assert.match(await text(), /\d{2}\/\d{2}\/\d{4}/, "dates as dd/mm/yyyy");
assert.equal(
  await page.$eval("nav a[aria-current=page]", (a) => a.textContent),
  "Productos",
);
assert.ok(await page.$('a[href="#main"]'), "skip link to the content");
await screenshot("products");
await phone(() => screenshot("products-movil"));
await page.click(toggle);
await page.reload({ waitUntil: "networkidle0" });
await settled();
await screenshot("products-dark");
await page.click(toggle);
assert.equal(await isDark(), false);

const ingredientRuns = (
  await page.$$eval("tbody tr td:nth-child(2)", (cells) =>
    cells.map((c) => c.innerText.trim()),
  )
).filter((v, i, all) => v !== all[i - 1]);
assert.equal(
  new Set(ingredientRuns).size,
  ingredientRuns.length,
  "products of one ingredient sit together",
);

step("the field's button or Enter searches; a filter applies when chosen");
const searchBox = 'input[name="q"]';
const allProducts = await page.$$eval("tbody tr", (r) => r.length);
const searchInUrl = (q) =>
  page.waitForFunction(
    (q) => (new URL(location.href).searchParams.get("q") ?? "") === q,
    {},
    q,
  );
const rowsShown = (n) =>
  page.waitForFunction(
    (n) => document.querySelectorAll("tbody tr").length === n,
    {},
    n,
  );
await page.type(searchBox, "fecula");
// Longer than the 300 ms a field without a button waits before searching.
await new Promise((r) => setTimeout(r, 800));
assert.equal(
  new URL(page.url()).searchParams.get("q"),
  null,
  "with a search button, typing alone does not search",
);
await page.click('search button[aria-label="Buscar"]');
await searchInUrl("fecula");
await rowsShown(1);
await page.click('button[aria-label="Borrar la búsqueda"]');
await searchInUrl("");
await rowsShown(allProducts);
assert.deepEqual(
  await page.$eval(searchBox, (e) => [e.value, e === document.activeElement]),
  ["", true],
  "× empties the field and leaves the focus in it",
);
await page.type(searchBox, "fecula");
await page.keyboard.press("Enter");
await searchInUrl("fecula");
await rowsShown(1);
await page.select('select[name="filtro"]', "sin-precio");
await waitText("Ningún producto coincide");
assert.equal(
  new URL(page.url()).searchParams.get("filtro"),
  "sin-precio",
  "choosing a filter applies it",
);
// × searches again without the text but keeps the filter; then some text typed and not searched.
await page.click('button[aria-label="Borrar la búsqueda"]');
await searchInUrl("");
await page.type(searchBox, "xyz");
await page.click('main p a[href="/products"]');
await page.waitForFunction(() => !location.search.includes("filtro"));
await rowsShown(allProducts);
assert.deepEqual(
  await page.$$eval('input[name="q"], select[name="filtro"]', (els) =>
    els.map((e) => e.value),
  ),
  ["", ""],
  "«Limpiar» empties the search (even text not searched) and the filter",
);

step("create a product with a new ingredient");
assert.ok(await page.$('main a[href="/products?nuevo=1#nuevo-producto"]'));
await page.goto(`${BASE}/products?nuevo=1#nuevo-producto`, {
  waitUntil: "networkidle0",
});
assert.equal(
  await page.$eval("#nuevo-producto", (d) => d.open),
  true,
  "«Nuevo producto» at the top opens the form",
);
await fill("details form", {
  brand: "Prueba",
  name: "Azúcar smoke",
  package_size: "1000",
  unit: "g",
  ingredient: "Azúcar smoke",
});
await nav(() => clickButton("Crear producto"));
assert.match(new URL(page.url()).pathname, /^\/products\/[0-9a-f-]{36}$/);
await waitText("Prueba Azúcar smoke 1,000\u00a0g");

step("duplicate product is rejected with a message");
const productUrl = page.url();
await page.goto(`${BASE}/products`, { waitUntil: "networkidle0" });
await openDetails("Nuevo producto");
await fill("details form", {
  brand: "Prueba",
  name: "Azúcar smoke",
  package_size: "1000",
  unit: "g",
});
await clickButton("Crear producto");
await waitText("Ya existe un registro con esos datos.");

step("find the new product without accents, filter it, open its price form");
await page.goto(`${BASE}/products?q=azucar+SMOKE`, {
  waitUntil: "networkidle0",
});
assert.equal(await page.$$eval("tbody tr", (r) => r.length), 1);
assert.match(await text(), /Sin precio/);
await page.select('select[name="filtro"]', "sin-precio");
await page.waitForFunction(
  () => new URL(location.href).searchParams.get("filtro") === "sin-precio",
);
assert.equal(
  new URL(page.url()).searchParams.get("q"),
  "azucar SMOKE",
  "a price filter keeps the search",
);
assert.equal(await page.$$eval("tbody tr", (r) => r.length), 1);
await screenshot("products-search");
await phone(() => screenshot("products-search-movil"));
await nav(() => page.click('tbody a[href$="#anadir-precio"]'));
assert.equal(page.url(), `${productUrl}#anadir-precio`);

step("add a price with a new supplier and source URL");
await fill("section form", {
  price: "125.50",
  supplier: "Super Smoke",
  source_url: "https://example.com/azucar",
  notes: "Observación: smoke test",
});
// An earlier day, so the second price (today) makes a trend for the chart.
await page.$eval(
  'section form [name="observed_on"]',
  (e) => (e.value = "2026-11-20"),
);
await clickButton("Añadir precio");
await waitText("Super Smoke");
assert.match(await text(), /RD\$\s?125[.,]50/);
assert.match(await text(), /0[.,]1255/, "unit cost per g from v_price_history");
assert.equal(
  await page.$eval('section form [name="price"]', (e) => e.value),
  "",
  "form resets after adding",
);
assert.ok(
  await page.$('a[href="https://example.com/azucar"]'),
  "supplier links to the source",
);

step("double-click on Añadir precio records one price");
const rowsBefore = await page.$$eval("section tbody tr", (r) => r.length);
await fill("section form", { price: "99" });
const addBtn = await page.evaluateHandle(() =>
  [...document.querySelectorAll("button")].find((b) =>
    b.textContent.startsWith("Añadir precio"),
  ),
);
await addBtn.click({ count: 2, delay: 0 });
await page.waitForFunction(
  (n) => document.querySelectorAll("section tbody tr").length > n,
  {},
  rowsBefore,
);
await new Promise((r) => setTimeout(r, 2500));
await page.reload({ waitUntil: "networkidle0" });
assert.equal(
  await page.$$eval("section tbody tr", (r) => r.length),
  rowsBefore + 1,
  "exactly one new price",
);
await page.waitForSelector("section .recharts-surface", { timeout: 10000 });
await screenshot("product-price-history");
await phone(() => screenshot("product-price-history-movil"));

step("the list filters by the age of the latest price (today's here)");
const ageRows = async (filtro) => {
  await page.goto(`${BASE}/products?q=azucar+smoke&filtro=${filtro}`, {
    waitUntil: "networkidle0",
  });
  return page.$$eval("tbody tr", (r) => r.length);
};
assert.equal(await ageRows("7-dias"), 1);
assert.equal(await ageRows("mas-30-dias"), 0);
assert.match(await text(), /Ningún producto coincide/);
await page.goto(productUrl, { waitUntil: "networkidle0" });

step("edit product notes");
await openDetails("Editar producto");
assert.equal(
  await page.$("details input[name=package_size]:not([type=hidden])"),
  null,
  "size is fixed once the product has prices",
);
assert.match(await text(), /No se cambia porque ya tiene precios/);
await fill("details form", { notes: "Pendiente: smoke" });
await post(() => clickButton("Guardar"));
await waitText("Guardado.");
await page.reload({ waitUntil: "networkidle0" });
assert.equal(
  await page.$eval('details [name="notes"]', (e) => e.value),
  "Pendiente: smoke",
);

step("delete the unused product (and its prices)");
await openDetails("Editar producto");
await nav(() => clickButton("Borrar producto"));
assert.equal(new URL(page.url()).pathname, "/products");
assert.doesNotMatch(await text(), /Azúcar smoke/);

step("a product used in a recipe cannot be deleted");
await nav(() => page.click("tbody tr a"));
await openDetails("Editar producto");
await clickButton("Borrar producto");
await waitText("No se puede borrar: otros registros dependen de este.");

step("phone menu: opens, follows a link and closes");
await phone(async () => {
  await page.goto(BASE, { waitUntil: "networkidle0" });
  const menuButton = 'button[aria-label="Menú"]';
  await page.click(menuButton);
  assert.equal(
    await page.$eval(menuButton, (b) => b.getAttribute("aria-expanded")),
    "true",
  );
  await screenshot("menu-movil");
  await nav(() => page.click('#menu-movil a[href="/products"]'));
  assert.equal(new URL(page.url()).pathname, "/products");
  assert.equal(
    await page.$("#menu-movil"),
    null,
    "the menu closes after following a link",
  );
  assert.equal(
    await page.$eval(menuButton, (b) => b.getAttribute("aria-expanded")),
    "false",
  );
});

// --- Project, formulations, experiments ---------------------------------------------------
step("project page lists formulations and experiments");
await page.goto(BASE, { waitUntil: "networkidle0" });
// The project list has a «Tipo» column: open the food project, whatever the order.
const openProjectOfType = async (type) => {
  const link = await page.evaluateHandle(
    (t) =>
      [...document.querySelectorAll("tbody tr")]
        .find(
          (r) =>
            r.children[
              [...document.querySelectorAll("thead th")].findIndex(
                (th) => th.innerText === "Tipo",
              )
            ]?.innerText === t,
        )
        ?.querySelector("a"),
    type,
  );
  assert.ok(await link.evaluate((a) => !!a), `a project of type ${type}`);
  await nav(() => link.click());
};
await openProjectOfType("Alimentos");
const projectUrl = page.url();
const recipeRows = await page.$$eval("#recetas tbody tr", (r) => r.length);
const experimentRows = await page.$$eval(
  "#experimentos tbody tr",
  (r) => r.length,
);
assert.ok(
  recipeRows > 0 && experimentRows > 0,
  "the project lists its recipes and experiments",
);
await waitText("Hipótesis y conclusiones");
await phone(() => screenshot("project-movil"));

step("tested recipe is frozen; create a new version");
const completedExperiment = await page.evaluate(() =>
  [...document.querySelectorAll("#experimentos tbody tr")]
    .find((r) => r.innerText.includes("Realizado"))
    ?.querySelector("a")
    ?.getAttribute("href"),
);
assert.ok(completedExperiment, "a completed experiment exists");
await page.goto(BASE + completedExperiment, { waitUntil: "networkidle0" });
await nav(() => page.click('a[href*="/formulations/"]'));
await waitText("cantidades y productos congelados");
const frozenIngredients = await page.$$eval(
  "section:first-of-type tbody tr",
  (r) => r.length,
);
assert.equal(
  await page.$('[name="product_id"]'),
  null,
  "no add-ingredient form when frozen",
);
assert.equal(
  await page.$('tbody input[name="quantity"]:not([type="hidden"])'),
  null,
  "a frozen quantity is text, not a field",
);
await phone(async () => {
  assert.equal(
    await page.$eval(
      'section:first-of-type tbody tr:first-child label[for^="notes-"]',
      (l) => l.checkVisibility(),
    ),
    true,
    "on a phone each ingredient card names its notes field",
  );
  await screenshot("recipe-frozen-movil");
});

step("ingredient notes stay editable on a frozen recipe");
const noteForm = "section:first-of-type tbody tr:first-child form";
await fill(noteForm, {
  notes: "Observación: nota editada en receta congelada",
});
await post(() => page.click(`${noteForm} button[type=submit]`));
await page.reload({ waitUntil: "networkidle0" });
assert.equal(
  await page.$eval(`${noteForm} [name="notes"]`, (e) => e.value),
  "Observación: nota editada en receta congelada",
);
const frozenTitle = await page.$eval("h1", (h) => h.innerText);

await nav(() => clickButton("Crear versión nueva"));
const newVersionUrl = page.url();
await waitText("Borrador");
const h1 = await page.$eval("h1", (h) => h.innerText);
const [, code, v] = frozenTitle.match(/^(\S+) v(\d+)/);
assert.match(h1, new RegExp(`^${code} v\\d+`));
assert.ok(Number(h1.match(/ v(\d+)/)[1]) > Number(v), "higher version number");
assert.equal(
  await page.$$eval("section:first-of-type tbody tr", (r) => r.length),
  frozenIngredients,
  "ingredients copied",
);
assert.doesNotMatch(await text(), /congelados/);

step("new version: change a quantity, add and remove an ingredient");
const qtyForm = "section:first-of-type tbody tr:first-child form";
await fill(qtyForm, { quantity: "7" });
await post(() => page.click(`${qtyForm} button[type=submit]`));
const options = await page.$$eval(
  '[name="product_id"] option:not([disabled])',
  (o) => o.map((x) => x.value),
);
const used = frozenIngredients;
await page.select('[name="product_id"]', options[options.length - 1]);
await fill("section:first-of-type > form", { quantity: "3" });
await clickButton("Añadir ingrediente");
await page.waitForFunction(
  (n) =>
    document.querySelectorAll("section:first-of-type tbody tr").length !== n,
  {},
  used,
);
const afterAdd = await page.$$eval(
  "section:first-of-type tbody tr",
  (r) => r.length,
);
if (afterAdd === used) {
  // The last product was already in the recipe: the unique key rejects it.
  await waitText("Ya existe un registro con esos datos.");
} else {
  assert.equal(afterAdd, used + 1);
  await page.evaluate(() =>
    [...document.querySelectorAll("section:first-of-type tbody tr")]
      .at(-1)
      .querySelector("button.btn-danger")
      .click(),
  );
  await page.waitForFunction(
    (n) =>
      document.querySelectorAll("section:first-of-type tbody tr").length === n,
    {},
    used,
  );
}

step("serving size without unit is rejected");
await openDetails("Editar receta");
await fill("details form", { serving_size: "250", serving_unit: "" });
await page.click("details form button[type=submit]");
await waitText("Indica el tamaño de la ración y su unidad");
assert.equal(
  await page.$eval("details [name=serving_size]", (e) =>
    e.getAttribute("aria-invalid"),
  ),
  "true",
);
assert.match(
  await page.$eval("details [name=serving_size]", (e) =>
    e
      .getAttribute("aria-describedby")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent)
      .join(" "),
  ),
  /Indica el tamaño de la ración/,
  "the error describes its field",
);
assert.equal(
  await page.$eval(
    "details [name=serving_size]",
    (e) => e.labels[0]?.textContent,
  ),
  "Tamaño de la ración",
  "the label names only the control (error and hint are descriptions)",
);
assert.equal(
  await page.evaluate(() => document.activeElement?.getAttribute("name")),
  "serving_size",
  "focus goes to the field to fix",
);

step("create an experiment; completed needs a date; then the recipe freezes");
await page.goto(projectUrl, { waitUntil: "networkidle0" });
await openDetails("Nuevo experimento");
const newVersionId = newVersionUrl.split("/").at(-1);
await page.select(
  '#experimentos details [name="formulation_id"]',
  newVersionId,
);
await fill("#experimentos details form", {
  status: "completed",
  conditions: "Smoke",
});
await clickButton("Crear experimento");
await waitText("Un experimento realizado o fallido necesita fecha.");
await fill("#experimentos details form", { status: "planned" });
await nav(() => clickButton("Crear experimento"));
assert.match(new URL(page.url()).pathname, /\/experiments\//);
const experimentUrl = page.url();
const experimentId = experimentUrl.split("/").at(-1);
await waitText("Registrar datos");
await waitText(
  "La evaluación sensorial se registra cuando el experimento está realizado",
);
const editForm = "#capture-edit form";
const saveEdit = () =>
  post(() => page.click(`${editForm} button[type=submit]`));
await openDetails("Editar datos del experimento");
await page.$eval(
  `${editForm} [name="performed_on"]`,
  (e) => (e.value = "2026-11-27"),
);
await fill(editForm, { status: "completed" });
await saveEdit();

step(
  "a completed experiment cannot go back to planned (even forcing the option)",
);
await page.waitForFunction(
  () =>
    document.querySelectorAll("#capture-edit [name=status] option").length ===
    2,
  { timeout: 10000 },
);
assert.deepEqual(
  await page.$$eval(`${editForm} [name=status] option`, (o) =>
    o.map((x) => x.value),
  ),
  ["completed", "failed"],
);
await page.$eval(`${editForm} [name=status]`, (s) => {
  s.add(new Option("Planificado", "planned"));
  s.value = "planned";
});
await saveEdit();
await waitText("no vuelve a planificado");
await page.goto(newVersionUrl, { waitUntil: "networkidle0" });
await waitText("cantidades y productos congelados");

// --- Experiment report ----------------------------------------------------------------------
step("report: compare with the earlier run of the original recipe");
const referenceId = completedExperiment.split("/").at(-1);
await page.goto(experimentUrl, { waitUntil: "networkidle0" });
await openDetails("Editar datos del experimento");
await page.select(`${editForm} [name=baseline_experiment_id]`, referenceId);
await saveEdit();
await waitText("Comparado con");
assert.match(
  await text(),
  /Cambia/,
  "what changes against the reference (the quantity edited above)",
);

step("report: two evaluators here, one on the reference");
const evaluate = async (scores) => {
  await openDetails("Registrar evaluación sensorial");
  await fill("#capture-evaluation form", scores);
  await post(() => page.click("#capture-evaluation form button[type=submit]"));
  await page.waitForFunction(
    (ev) =>
      document.querySelector("table")?.closest("section") &&
      document.body.innerText.includes(ev),
    {},
    scores.evaluator,
  );
};
await openDetails("Registrar evaluación sensorial");
assert.equal(
  await page.$eval("#capture-evaluation [name=evaluator]", (e) => e.value),
  EMAIL.split("@")[0],
  "the signed-in person (no name saved: the start of the email) is proposed as evaluator",
);
await screenshot("evaluation-form");
// Liking on the hedonic scale (1-9); dulzor on the JAR scale (-2 to +2, 0 = justo).
await evaluate({
  evaluator: "e2e-ana",
  score__overall: "8",
  score__dulzor: "1",
  comment: "Más intenso",
});
await evaluate({
  evaluator: "e2e-luis",
  score__overall: "7",
  score__dulzor: "0",
});
await page.goto(BASE + completedExperiment, { waitUntil: "networkidle0" });
await evaluate({
  evaluator: "e2e-ana",
  score__overall: "6",
  score__dulzor: "-1",
});
await page.goto(experimentUrl, { waitUntil: "networkidle0" });
const report = await text();
assert.match(
  report,
  /7[.,]5 \/ 9/,
  "overall mean of the two evaluators, on the 9-point scale",
);
assert.match(
  report,
  /▲ \+1[.,]5 vs referencia/,
  "overall difference against the reference",
);
assert.doesNotMatch(
  await page.$eval(
    '[aria-label="Cifras clave"] > div',
    (tile) => tile.innerText,
  ),
  /\((mejor|peor)\)/,
  "one evaluation on the reference: the score difference is not called better or worse",
);
// Each dot scale is drawn twice (phone and desktop geometry); only the shown ones count.
// One chart per scale: Global (liking) and Dulzor (adjustment) never share an axis.
assert.deepEqual(
  await page.$$eval("figure svg[role=img]", (s) =>
    s
      .filter((x) => x.checkVisibility())
      .map((x) => x.querySelectorAll("g > title").length),
  ),
  [1, 1],
  "one dot scale per scale: Global, then Dulzor",
);
const dotLabels = await page.$$eval("figure svg[role=img]", (s) =>
  s.map((x) => x.getAttribute("aria-label")).join(" | "),
);
assert.match(dotLabels, /Global: media 7[.,]5.*referencia 6/);
assert.match(
  dotLabels,
  /Dulzor: media \+0[.,]5 \(de 0 a \+1\), referencia −1/,
  "JAR means keep their sign",
);
assert.match(
  report,
  /Le falta\s+Justo\s+Se pasa/,
  "JAR counts the answers on each side of «justo»",
);
assert.match(report, /Evaluado por 2 personas/);
await screenshot("experiment-report");
// The first row of the recipe table (the one with a «Cantidad» column), as the person reads it.
const quantityRowText = () =>
  page.evaluate(
    () =>
      [...document.querySelectorAll("table")]
        .find((t) =>
          [...t.querySelectorAll("thead th")].some(
            (th) => th.textContent === "Cantidad",
          ),
        )
        ?.querySelector("tbody tr")?.innerText,
  );
assert.doesNotMatch(
  await quantityRowText(),
  /Cantidad/,
  "on a desktop the column header names the column, not each cell",
);
await phone(async () => {
  assert.equal(
    await page.$$eval(
      "figure svg[role=img]",
      (s) =>
        s
          .find((x) => x.checkVisibility())
          .getAttribute("viewBox")
          .split(" ")[2],
    ),
    "300",
    "on a phone the chart uses its narrow geometry (labels stay readable)",
  );
  assert.match(
    await quantityRowText(),
    /Cantidad/,
    "on a phone each table row is a card whose cells show their column",
  );
  await screenshot("experiment-report-movil");
});

step("report: a conclusion and the hypothesis verdict");
await openDetails("Editar datos del experimento");
const hypothesisId = await page.$eval(
  `${editForm} [name=hypothesis_id] option:nth-child(2)`,
  (o) => o.value,
);
await page.select(`${editForm} [name=hypothesis_id]`, hypothesisId);
await saveEdit();
await waitText("Estado actual de la hipótesis");
const verdictSelect = "section form [name=status]";
const originalVerdict = await page.$eval(verdictSelect, (s) => s.value);
await openDetails("Añadir conclusión");
await fill("#capture-conclusion form", {
  statement: "Prueba e2e: la versión nueva puntúa más alto.",
});
await post(() => page.click("#capture-conclusion form button[type=submit]"));
await waitText("Prueba e2e: la versión nueva puntúa más alto.");
await page.select(verdictSelect, "supported");
await post(() => clickButton("Guardar veredicto"));
await waitText("(considera todos los experimentos): Respaldada");

step("report: the print view hides navigation and capture");
await page.emulateMediaType("print");
assert.deepEqual(
  await page.evaluate(() => [
    document.querySelector("header:has(nav)").checkVisibility(),
    document.querySelector("#capture-edit").checkVisibility(),
    document.querySelector("#section-4").checkVisibility(),
  ]),
  [false, false, true],
  "print shows the report, not the navigation or the capture forms",
);
// print:hidden must win over the element's other display utilities (flex, grid, sm:flex).
assert.deepEqual(
  await page.evaluate(() =>
    [...document.querySelectorAll('[class~="print:hidden"]')]
      .filter((el) => el.checkVisibility())
      .map((el) => el.outerHTML.slice(0, 80)),
  ),
  [],
  "every print:hidden element is hidden when printing",
);
await screenshot("experiment-report-print");
await page.emulateMediaType("screen");

step("theme: the toggle switches to dark and the choice survives a reload");
await page.click(toggle);
await page.reload({ waitUntil: "networkidle0" });
assert.equal(
  await isDark(),
  true,
  "dark after a reload (cookie read by the root layout)",
);
await settled();
await screenshot("experiment-report-dark");
await page.click(toggle);
assert.equal(await isDark(), false);

step("comparator: grouped bars and the tables");
await page.goto(
  `${projectUrl}/compare?e=${experimentId}&e=${referenceId}&e=not-a-uuid`,
  { waitUntil: "networkidle0" },
);
await page.waitForSelector(".recharts-surface", { timeout: 10000 });
const comparison = await text();
assert.match(comparison, /Composición/);
assert.match(
  comparison,
  /7[.,]5 \(n=2, desv\. 0[.,]71\)/,
  "overall with its n and spread",
);
assert.match(comparison, /6 \(n=1\)/, "one evaluation: no spread");
assert.match(
  comparison,
  /\+0[.,]5 \(n=2\)\s*le falta 0 · justo 1 · se pasa 1/,
  "the adjustment mean keeps its sign, with its counts",
);
assert.equal(
  await page.$$eval(".recharts-wrapper", (s) => s.length),
  2,
  "one chart per scale: liking and adjustment",
);
assert.ok(
  await page.$("tr.font-semibold .badge"),
  "rows that change are marked «Cambia»",
);
await screenshot("compare");
await phone(async () => {
  // Recharts measures its box after hydration: wait for both charts to draw their bars.
  await page.waitForFunction(
    () =>
      document.querySelectorAll(".recharts-wrapper .recharts-bar-rectangle")
        .length > 0,
    { timeout: 10000 },
  );
  assert.equal(
    await page.$$eval(".recharts-wrapper", (s) => s.length),
    2,
    "both charts are drawn on a phone",
  );
  await screenshot("compare-movil");
});
await page.click(toggle);
await settled();
await screenshot("compare-dark");
await page.click(toggle);

// --- Tools project ------------------------------------------------------------------------------
step(
  "tools project: evaluations, inventory, the 8 criteria and the user's decision",
);
await page.goto(BASE, { waitUntil: "networkidle0" });
await openProjectOfType("Herramientas");
assert.equal(await page.$("#recetas"), null, "a tools project has no recipes");
await screenshot("tools-project");
await phone(() => screenshot("tools-project-movil"));
assert.ok(
  (await page.$$eval("#evaluaciones tbody tr", (r) => r.length)) > 0,
  "the project lists its evaluations",
);
assert.ok(
  (await page.$$eval("#inventario tbody tr", (r) => r.length)) > 0,
  "the inventory lists what is in use",
);
const evaluationLink = await page.evaluateHandle(() =>
  [...document.querySelectorAll("#evaluaciones tbody tr")]
    .find((r) => r.innerText.includes("Realizada"))
    ?.querySelector("a"),
);
assert.ok(
  await evaluationLink.evaluate((a) => !!a),
  "a completed evaluation exists",
);
await nav(() => evaluationLink.click());
assert.match(new URL(page.url()).pathname, /\/evaluations\/[0-9a-f-]{36}$/);
assert.match(
  await page.$eval(
    "nav[aria-label='Migas de pan'] a[href$='#evaluaciones']",
    (a) => a.getAttribute("aria-label"),
  ),
  /^[A-Z]+-\d+, sección Evaluaciones del proyecto$/,
  "the project crumb names the project and the section",
);
assert.equal(
  await page.$$eval("[data-criterion]", (c) => c.length),
  8,
  "the 8 criteria are listed",
);
assert.deepEqual(
  await page.$$eval(
    '[aria-label="Resumen de la evaluación"] > div > p:first-child',
    (p) => p.map((x) => x.textContent),
  ),
  ["Recomendación", "Decisión", "Comprobaciones", "Cobertura"],
  "the four key figures",
);
const originalDecision = await page.$eval('[name="decision"]', (s) => s.value);
const originalDate = await page.$eval('[name="decided_on"]', (i) => i.value);
const newDecision = originalDecision === "reject" ? "adopt" : "reject";
const newLabel = { adopt: "Adoptar", reject: "No adoptar" }[newDecision];
await fill("form", { decision: newDecision });
await post(() => clickButton("Guardar decisión"));
await waitText("Guardado.");
await page.reload({ waitUntil: "networkidle0" });
assert.match(
  await page.$eval("section[aria-labelledby=decision]", (s) => s.innerText),
  new RegExp(`${newLabel} · \\d{2}/\\d{2}/\\d{4}`),
  "the saved decision is shown",
);
await fill("form", { decision: "" });
await post(() => clickButton("Guardar decisión"));
await waitText("Guardado.");
await page.reload({ waitUntil: "networkidle0" });
assert.match(
  await page.$$eval(
    '[aria-label="Resumen de la evaluación"] > div',
    (t) => t[1].innerText,
  ),
  /Sin decidir/,
  "an evaluation without a decision says «Sin decidir»",
);
// The data is real: put the decision back as it was (blank also clears the date).
await fill("form", { decision: originalDecision });
await page.$eval('[name="decided_on"]', (i, v) => (i.value = v), originalDate);
await post(() => clickButton("Guardar decisión"));
await waitText("Guardado.");
await page.reload({ waitUntil: "networkidle0" });
assert.equal(
  await page.$eval('[name="decision"]', (s) => s.value),
  originalDecision,
  "the original decision is restored",
);
await screenshot("tool-evaluation");
await phone(() => screenshot("tool-evaluation-movil"));
await page.click(toggle);
await page.reload({ waitUntil: "networkidle0" });
await settled();
await screenshot("tool-evaluation-dark");
await page.click(toggle);
assert.equal(await isDark(), false);

// --- Project list: keys, search, filters, areas ---------------------------------------------------
step("projects: keys, search without accents, filters and areas");
const listForm = 'form[method="get"]';
const listKeys = async () =>
  (
    await page.$$eval("tbody tr", (r) =>
      r.map((x) => x.innerText.match(/^[A-Z]{3}-\d+/)?.[0]),
    )
  ).filter(Boolean);
const search = async (values) => {
  await fill(listForm, { q: "", tipo: "", estado: "", area: "", ...values });
  await nav(() => clickButton("Buscar"));
};
await page.goto(BASE, { waitUntil: "networkidle0" });
const allKeys = await listKeys();
assert.ok(
  allKeys.includes("ALI-1") && allKeys.includes("HER-1"),
  `the list shows the project keys: ${allKeys}`,
);
const aliArea = await page.evaluate(
  () =>
    [...document.querySelectorAll("tbody tr")].find((r) =>
      r.innerText.startsWith("ALI-1"),
    )?.children[
      [...document.querySelectorAll("thead th")].findIndex(
        (th) => th.innerText === "Área",
      )
    ]?.innerText,
);
assert.ok(aliArea && aliArea !== "Sin área", "ALI-1 has its area");
assert.equal(
  await page.$eval(
    'details select[name="area_id"] option',
    (o) => o.textContent,
  ),
  "Sin área",
  "the project form offers «Sin área» first",
);
await screenshot("projects");
await phone(async () => {
  await screenshot("projects-movil");
  await openDetails("Áreas");
  await screenshot("projects-areas-movil");
});
await page.click(toggle);
await page.reload({ waitUntil: "networkidle0" });
await settled();
await screenshot("projects-dark");
await page.click(toggle);
assert.equal(await isDark(), false);
assert.match(
  await text(),
  /^[\s\S]*2 proyectos/,
  "without filters the count is the total",
);

// With a filter the filters panel is open on a phone (the page is loaded with it).
await page.goto(`${BASE}/?tipo=tools`, { waitUntil: "networkidle0" });
await phone(async () => {
  assert.equal(
    await page.$eval("details.filters", (d) => d.open),
    true,
    "a filter in the URL opens «Filtros» on a phone",
  );
  await screenshot("projects-filters-movil");
});

await search({ q: "optimizacion" });
assert.ok(
  (await listKeys()).includes("ALI-1"),
  "«optimizacion» (no accent) finds the chocolate project",
);
assert.match(
  await text(),
  /1 de \d+ proyectos/,
  "with a search the count says how many of the total",
);
assert.equal(
  await page.$eval("search [name=q]", (i) => i.getAttribute("autocomplete")),
  "off",
);
await screenshot("projects-search");
await search({ tipo: "tools" });
const toolKeys = await listKeys();
assert.ok(
  toolKeys.includes("HER-1") && toolKeys.every((k) => k.startsWith("HER-")),
  `Tipo = Herramientas: ${toolKeys}`,
);
assert.equal(
  await page.$eval('[name="tipo"]', (s) => s.value),
  "tools",
  "the selector keeps the chosen value",
);
const aliAreaId = await page.$eval(
  '[name="area"]',
  (s, n) => [...s.options].find((o) => o.textContent === n)?.value,
  aliArea,
);
await search({ area: aliAreaId });
assert.ok(
  (await listKeys()).includes("ALI-1"),
  "filtering by the area of ALI-1 keeps it",
);
await search({ area: "none" });
assert.ok(
  !(await listKeys()).includes("ALI-1"),
  "«Sin área» leaves out the projects that have one",
);
await search({ q: "zzzxqj" });
await waitText("Ningún proyecto coincide con «zzzxqj»");
await screenshot("projects-empty");
const clear = await page.evaluateHandle(() =>
  [...document.querySelectorAll("main a")].find(
    (a) => a.textContent === "Limpiar",
  ),
);
await nav(() => clear.click());
assert.equal(
  await page.$eval('[name="q"]', (i) => i.value),
  "",
  "«Limpiar» empties the search",
);
await page.goto(`${BASE}/?tipo=nope&area=x&estado=%25`, {
  waitUntil: "networkidle0",
});
assert.deepEqual(
  await listKeys(),
  allKeys,
  "unknown filter values are ignored",
);
await page.goto(BASE, { waitUntil: "networkidle0" });

// The data is real: the test area is created, renamed and deleted; an area in use survives the delete.
const areaInput = (name) =>
  page.evaluateHandle(
    (n) =>
      [...document.querySelectorAll('#areas ul input[name="name"]')].find(
        (i) => i.value === n,
      ),
    name,
  );
const areaPanel = async () => {
  await page.goto(BASE, { waitUntil: "networkidle0" });
  await openDetails("Áreas");
};
await areaPanel();
const areaCount = await page.$$eval("#areas ul li", (l) => l.length);
await fill("#areas form.form-grid", { name: "Área e2e", notes: "Prueba" });
await post(() => clickButton("Crear área"));
await page.waitForFunction(
  (n) => document.querySelectorAll("#areas ul li").length > n,
  {},
  areaCount,
);
await fill("#areas form.form-grid", { name: "área E2E" });
await post(() => clickButton("Crear área"));
await waitText("Ya existe un registro con esos datos.");
await areaPanel();
await screenshot("projects-areas");
const created = await areaInput("Área e2e");
assert.ok(await created.evaluate((i) => !!i), "the new area is listed");
await created.evaluate((i) => (i.value = ""));
await created.type("Área e2e renombrada");
await post(() => created.press("Enter"));
await areaPanel();
assert.ok(
  await (await areaInput("Área e2e renombrada")).evaluate((i) => !!i),
  "the renamed area is listed",
);
const deleteAreaButton = (name) =>
  page.evaluate((n) => {
    const li = [...document.querySelectorAll("#areas ul li")].find(
      (l) => l.querySelector('input[name="name"]')?.value === n,
    );
    li.querySelector("button.btn-danger").click();
  }, name);
await post(() => deleteAreaButton("Área e2e renombrada"));
await areaPanel();
assert.equal(
  await page.$$eval("#areas ul li", (l) => l.length),
  areaCount,
  "the test area is gone",
);
// An area in use offers no delete button (the database refuses it anyway): it says it is in use.
const aliRow = await page.evaluate((n) => {
  const li = [...document.querySelectorAll("#areas ul li")].find(
    (l) => l.querySelector('input[name="name"]')?.value === n,
  );
  return {
    deletable: !!li.querySelector("button.btn-danger"),
    text: li.innerText,
  };
}, aliArea);
assert.equal(aliRow.deletable, false, "an area in use has no delete button");
assert.match(aliRow.text, /En uso · 1 proyecto/);
await page.click(toggle);
await page.reload({ waitUntil: "networkidle0" });
await openDetails("Áreas");
await settled();
await screenshot("projects-areas-dark");
await page.click(toggle);
assert.equal(await isDark(), false);
await page.goto(`${BASE}/?areas=1#areas`, { waitUntil: "networkidle0" });
assert.equal(
  await page.$eval("#areas", (d) => d.open),
  true,
  "«Gestionar áreas» opens the panel",
);

assert.equal(
  (
    await page.goto(`${BASE}/projects/not-a-uuid`, {
      waitUntil: "networkidle0",
    })
  ).status(),
  404,
  "a bad project id is a 404",
);
problems.splice(
  problems.findIndex((p) => p.includes("404")),
  1,
); // the browser logs that expected 404
await page.goto(BASE, { waitUntil: "networkidle0" });
await openProjectOfType("Alimentos");
assert.match(
  await page.title(),
  /^ALI-1 · /,
  "the tab names the key and the title",
);
assert.doesNotMatch(
  await page.$eval("nav[aria-label='Migas de pan']", (n) => n.innerText),
  /ALI-1/,
  "the key is not repeated in the breadcrumb",
);
assert.match(
  await page.$eval("h1", (h) => h.parentElement.innerText),
  new RegExp(`ALI-1[\\s\\S]*Tipo: Alimentos · Área: ${aliArea}`),
);
await screenshot("project-header");
await phone(() => screenshot("project-header-movil"));
await page.click(toggle);
await page.reload({ waitUntil: "networkidle0" });
await settled();
await screenshot("project-header-dark");
await page.click(toggle);
assert.equal(await isDark(), false);

step("clean up: verdict, conclusion and the reference's scores");
await page.goto(experimentUrl, { waitUntil: "networkidle0" });
await page.select(verdictSelect, originalVerdict);
await post(() => clickButton("Guardar veredicto"));
await post(() => page.click("section li form button[type=submit]"));
await page.waitForFunction(
  () => !document.body.innerText.includes("Prueba e2e: la versión nueva"),
);
await page.goto(BASE + completedExperiment, { waitUntil: "networkidle0" });
await post(() =>
  page.evaluate(() =>
    [...document.querySelectorAll("tr")]
      .find((r) => r.innerText.startsWith("e2e-ana"))
      ?.querySelector("button")
      .click(),
  ),
);
await page.waitForFunction(() => !document.body.innerText.includes("e2e-ana"));

step("clean up: delete the experiment, then the new version");
await page.goto(experimentUrl, { waitUntil: "networkidle0" });
await openDetails("Editar datos del experimento");
await nav(() => clickButton("Borrar experimento"));
await page.goto(newVersionUrl, { waitUntil: "networkidle0" });
await openDetails("Editar receta");
await nav(() => clickButton("Borrar versión"));
assert.equal(page.url(), projectUrl);

// --- Passkeys -------------------------------------------------------------------------------
step("register a passkey");
await nav(() => page.click('a[href="/account"]'));
await waitText("Aún no tienes passkeys.");
await clickButton("Añadir passkey");
await page
  .waitForFunction(() => document.querySelectorAll("tbody tr").length === 1, {
    timeout: 15000,
  })
  .catch(async () => {
    throw new Error(`passkey not listed: ${await text()}`);
  });

step("sign out and sign in with the passkey");
await nav(() => clickButton("Salir"));
assert.equal(new URL(page.url()).pathname, "/login");
await turnstile();
await nav(() => clickButton("Entrar con passkey"));
assert.equal(new URL(page.url()).pathname, "/");
await waitText("Proyectos");

step("delete the passkey");
await nav(() => page.click('a[href="/account"]'));
await page.waitForFunction(
  () => document.querySelectorAll("tbody tr").length === 1,
);
await clickButton("Borrar");
await waitText("Aún no tienes passkeys.");

step("a name in Cuenta is saved; blank clears it");
const nameValue = () => page.$eval('form [name="name"]', (e) => e.value);
for (const name of ["Persona e2e", ""]) {
  await fill("form", { name });
  await post(() => clickButton("Guardar nombre"));
  await waitText("Guardado.");
  await page.reload({ waitUntil: "networkidle0" });
  assert.equal(
    await nameValue(),
    name,
    "the saved name is shown after a reload",
  );
}

step("phone menu: sign out");
await phone(async () => {
  await page.click('button[aria-label="Menú"]');
  await nav(() => page.click("#menu-movil button[type=submit]"));
  assert.equal(new URL(page.url()).pathname, "/login");
});

step("every delete asked before deleting");
for (const [what, question] of [
  ["product", /^¿Borrar este producto\?/],
  ["ingredient", /^¿Quitar .+ de la receta\?$/],
  ["recipe version", /^¿Borrar esta versión de la receta\?/],
  ["experiment", /^¿Borrar este experimento\?/],
  [
    "an evaluator's scores",
    /^¿Borrar todas las notas de .+ en este experimento\?$/,
  ],
  ["conclusion", /^¿Borrar esta conclusión\?$/],
  ["area", /^¿Borrar el área «.+»\? Solo se puede si no tiene proyectos\.$/],
  [
    "passkey",
    /^¿Borrar la passkey .*creada el .+ Ya no podrás entrar con ella\.$/,
  ],
])
  assert.ok(
    dialogs.some((m) => question.test(m)),
    `deleting a ${what} asks first`,
  );

// The violations are printed after the clean-up; the assertion comes last so it does not hide the browser errors.
step("accessibility: WCAG 2.2 AA on every captured screen (axe-core)");
for (const v of a11yViolations)
  console.log(
    `${v.screen} · ${v.rule} (${v.impact}) [${v.criteria.join(", ")}] · ${v.selectors.join(" | ")}`,
  );

await browser.close();
const relevant = problems.filter(
  (p) =>
    !/turnstile|challenges\.cloudflare|Private Access Token|status of 401/i.test(
      p,
    ),
);
if (relevant.length) {
  console.log(`Browser errors:\n${relevant.join("\n")}`);
  process.exit(1);
}
assert.deepEqual(a11yViolations, [], "no WCAG 2.2 AA violations (axe-core)");
console.log("OK");
