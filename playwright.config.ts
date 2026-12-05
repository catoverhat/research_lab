import { defineConfig } from "@playwright/test";

// The e2e builds and starts its own app on 3001, so it never meets `pnpm dev` on 3000
// (both are passkey origins in supabase/config.toml).
const baseURL = "http://localhost:3001";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  // Files run side by side, each in its own worker; the tests of a file, in order.
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL, channel: "msedge", viewport: { width: 1280, height: 900 } },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "signed-in",
      dependencies: ["setup"],
      testIgnore: /auth\.(setup|spec)\.ts|account\.spec\.ts/,
      use: { storageState: "e2e/.auth/user.json" },
    },
    // These sign in by themselves.
    { name: "own-login", testMatch: /(auth|account)\.spec\.ts/ },
  ],
  webServer: {
    command: "pnpm build && pnpm start --port 3001",
    url: `${baseURL}/login`,
    // A busy 3001 fails the run at once instead of testing someone else's server.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
