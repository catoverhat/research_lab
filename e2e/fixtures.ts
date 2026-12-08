import { execFile } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  test as base,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import axe from "axe-core";

declare global {
  interface Window {
    axe: typeof axe;
  }
}

export { expect };

export const EMAIL = process.env.E2E_EMAIL ?? "local@research-lab.test";
export const PASSWORD = process.env.E2E_PASSWORD ?? "local-dev-password";

const DESKTOP = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
// What Cloudflare's widget logs in an automated browser: not a fault of the app.
const EXPECTED_ERRORS =
  /turnstile|challenges\.cloudflare|Private Access Token|status of 401|\(http\S*\/favicon\.ico\)/i;
// Impeccable's design detector (pinned in package.json) reads the page through a DevTools port:
// one per worker, so parallel workers never share a browser.
const IMPECCABLE = fileURLToPath(
  import.meta.resolve("impeccable/cli/bin/cli.js"),
);
const CDP_PORT = 9400;

type Fixtures = { browserErrors: string[]; dialogs: string[] };

export const test = base.extend<Fixtures>({
  launchOptions: [
    async ({ launchOptions }, use, { parallelIndex }) => {
      await use({
        ...launchOptions,
        args: [
          ...(launchOptions.args ?? []),
          `--remote-debugging-port=${CDP_PORT + parallelIndex}`,
        ],
      });
    },
    { scope: "worker" },
  ],
  // A test that expects an error (the 404 check) removes it from this list.
  browserErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on(
        "console",
        (m) =>
          m.type() === "error" &&
          errors.push(`console: ${m.text()} (${m.location().url})`),
      );
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await use(errors);
      expect(
        errors.filter((e) => !EXPECTED_ERRORS.test(e)),
        "browser errors",
      ).toEqual([]);
    },
    { auto: true },
  ],
  // Every confirmation is accepted and kept: each spec checks that its deletes asked first.
  dialogs: [
    async ({ page }, use) => {
      const messages: string[] = [];
      page.on("dialog", (d) => {
        messages.push(d.message());
        void d.accept();
      });
      await use(messages);
    },
    { auto: true },
  ],
});

// Loads a page and waits for the network to settle, so the forms are hydrated before they are used.
export const go = (page: Page, url: string) =>
  page.goto(url, { waitUntil: "networkidle" });

// Waits for the POST of a Server Action that `fn` triggers.
export async function post(page: Page, fn: () => Promise<unknown>) {
  const origin = new URL(page.url()).origin;
  await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === "POST" && r.url().startsWith(origin),
    ),
    fn(),
  ]);
}

// Holds the navigation requests (RSC, not prefetches) until the returned `release()` is called:
// a slow network, to see what the page shows while it waits.
export async function holdNavigation(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*", async (route) => {
    const h = route.request().headers();
    if (h.rsc && !h["next-router-prefetch"]) await gate;
    await route.continue();
  });
  return release;
}

// Waits for the transitions in progress to end, so a capture and its contrast check see the final look.
export const transitionsEnded = (page: Page) =>
  page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );

// Deletes through its alert dialog: opens it from `trigger`, checks that its title is the question
// and presses the delete button inside it (the one that is not «Cancelar»).
export async function confirmDelete(
  page: Page,
  trigger: Locator,
  question: string | RegExp,
) {
  await trigger.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog, "deleting asks first").toHaveAccessibleName(question);
  await dialog.getByRole("button", { name: /^(Borrar|Quitar)/ }).click();
}

// A success toast, found by its title. Hovering pauses its timer (Base UI), so a capture can take its
// time, and it waits for the fade-in to end before axe measures its colors.
export async function toastShown(page: Page, text: string) {
  const toast = page.getByRole("dialog", { name: text }).first();
  await expect(toast).toBeVisible();
  await toast.hover();
  await expect(toast).toHaveCSS("opacity", "1");
  await page.waitForFunction(() => document.getAnimations().length === 0);
  return toast;
}

// Closes, one by one with «Cerrar», the toasts whose button has this name (each leaves before the next).
export async function closeToasts(page: Page, name: RegExp) {
  const closers = page.getByRole("button", { name });
  for (let left = await closers.count(); left > 0; left--) {
    await closers.first().click();
    await expect(closers).toHaveCount(left - 1);
  }
}

// Fills the fields found by name inside `scope`: a select picks its option, a radio group its value.
export async function fill(scope: Locator, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) {
    const field = scope.locator(`[name="${name}"]`).first();
    const [tag, type] = await field.evaluate((e) => [
      e.tagName,
      (e as HTMLInputElement).type,
    ]);
    if (tag === "SELECT") await field.selectOption(value);
    else if (type === "radio")
      await scope.locator(`[name="${name}"][value="${value}"]`).first().check();
    else await field.fill(value);
  }
}

// Opens a <details> by its summary text; leaves it open if it already is (a click would close it).
export async function openDetails(page: Page, summaryText: string) {
  const summary = page.locator("summary", { hasText: summaryText }).first();
  const details = summary.locator("..");
  if (!(await details.evaluate((d) => (d as HTMLDetailsElement).open)))
    await summary.click();
  await expect(details).toHaveJSProperty("open", true);
}

// The project list has a «Tipo» column: open the project of a type, whatever the order.
export async function openProject(page: Page, type: string) {
  const column = (await page.locator("thead th").allInnerTexts()).indexOf(
    "Tipo",
  );
  await page
    .locator("tbody tr")
    .filter({
      has: page.locator(`:scope > :nth-child(${column + 1})`, {
        hasText: type,
      }),
    })
    .locator("a")
    .first()
    .click();
  // Wait for the project page: a check that also holds on the list would pass early, and a reload would cancel the click.
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
}

// Switches to dark, reloads (unless told not to) to prove the choice survives, runs fn and switches back.
export async function dark(
  page: Page,
  fn: () => Promise<void>,
  { reload = true } = {},
) {
  const toggle = page.locator(
    'button[aria-label="Cambiar entre modo claro y oscuro"]',
  );
  const html = page.locator("html");
  await toggle.click();
  if (reload) await page.reload({ waitUntil: "networkidle" });
  await expect(html, "dark (cookie read by the root layout)").toHaveClass(
    /dark/,
  );
  // A shot right after a switch waits for the 100 ms color transitions to end.
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await fn();
  await toggle.click();
  await expect(html).not.toHaveClass(/dark/);
}

export async function login(page: Page, email: string, password: string) {
  // Not `go`: Turnstile keeps a blob: request open, so the network never goes idle on /login.
  await page.goto("/login");
  // The local Turnstile test keys give a token to an automated browser.
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(
    /.+/,
    { timeout: 20_000 },
  );
  await fill(page.locator("form"), { email, password });
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/");
}

// Impeccable's findings on the page as the browser shows it: design quality outside WCAG (line length,
// boxes inside boxes, cramped text…). Advisories are left out and telemetry is off. A false positive is
// waived on its element with data-impeccable-ignore="<rule>"; one about the whole page, in `waive`.
async function designFindings(page: Page, waive: string[]) {
  const port = CDP_PORT + test.info().parallelIndex;
  const args = ["detect", "--cdp", `${port}`, "--target", page.url()];
  const { code, failure, stdout } = await new Promise<{
    code: number | string;
    failure: string;
    stdout: string;
  }>((resolve) =>
    execFile(
      process.execPath,
      [IMPECCABLE, ...args, "--json", "--no-advisory"],
      {
        env: { ...process.env, DO_NOT_TRACK: "1" },
        timeout: 30_000,
        maxBuffer: 16 * 1024 * 1024,
      },
      (error, stdout, stderr) =>
        resolve({
          // A number is the detector's exit code; a string is Node's (timeout, ENOENT, maxBuffer).
          code: error ? (error.code ?? error.signal ?? "killed") : 0,
          failure: `${error?.message ?? ""}\n${stderr}`,
          stdout,
        }),
    ),
  );
  // 0: clean, 2: findings, anything else: the page could not be scanned.
  if (code !== 0 && code !== 2)
    throw new Error(
      `impeccable detect failed (${code}) on ${page.url()} through port ${port} (busy with another browser?): ${failure}`,
    );
  let findings: { antipattern: string; snippet: string; selector?: string }[];
  try {
    findings = JSON.parse(stdout);
  } catch {
    throw new Error(`impeccable detect gave no JSON: ${stdout.slice(0, 300)}`);
  }
  return findings
    .filter((f) => !waive.includes(f.antipattern))
    .map((f) => `${f.antipattern} · ${f.snippet} · ${f.selector ?? ""}`);
}

// Checks the screen against the accessibility target (WCAG 2.2 AA, defined in docs/design/DESIGN.md "Accessibility")
// and against Impeccable's design rules. No axe rule is turned off; `waive` names the Impeccable rules this
// one screen is exempt from, each with its reason at the call. E2E_SCREENSHOTS=<dir> also saves a
// full-page screenshot, only if it changed.
export async function shot(
  page: Page,
  name: string,
  { waive = [] as string[] } = {},
) {
  // evaluate, not addScriptTag: the app's CSP could block an inline script.
  if (!(await page.evaluate(() => !!window.axe)))
    await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return result.violations.map(
      (v) =>
        `${v.id} (${v.impact}) [${v.tags.filter((t) => /^wcag\d{3,}$/.test(t)).join(", ")}] · ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    );
  });
  expect.soft(violations, `WCAG 2.2 AA on ${name} (axe-core)`).toEqual([]);
  expect
    .soft(await designFindings(page, waive), `design on ${name} (Impeccable)`)
    .toEqual([]);

  const dir = process.env.E2E_SCREENSHOTS;
  if (!dir) return;
  const file = join(dir, `${name}.png`);
  const image = await page.screenshot({
    fullPage: true,
    animations: "disabled",
  });
  if (existsSync(file) && readFileSync(file).equals(image)) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, image);
  appendFileSync(join(dir, "changed.txt"), `${name}\n`);
}

// Loads the page at phone width (390px) as a phone would, checks nothing scrolls sideways, runs fn,
// then goes back to the desktop size: card tables, the phone chart geometry.
export async function phone(page: Page, fn: () => Promise<void>) {
  await page.setViewportSize(PHONE);
  await page.reload({ waitUntil: "networkidle" });
  try {
    const where = new URL(page.url()).pathname;
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, `no sideways scroll on a phone: ${where}`).toBe(0);
    // Content wider than its own box is clipped by an ancestor without making the page scroll.
    // Scrollable boxes (overflow auto or scroll) and content inside a visually hidden box (sr-only:
    // a 1px box that clips) are allowed.
    const clipped = await page.evaluate(() => {
      const inHiddenBox = (el: Element) => {
        for (
          let a: Element | null = el;
          a && a !== document.body;
          a = a.parentElement
        ) {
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
    expect(clipped, `no clipped content on a phone: ${where}`).toEqual([]);
    await fn();
  } finally {
    await page.setViewportSize(DESKTOP);
  }
}
