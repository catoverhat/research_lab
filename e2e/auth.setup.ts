import { EMAIL, login, PASSWORD, test as setup } from "./fixtures";

// One password login for every spec that runs signed in.
setup("sign in", async ({ page }) => {
  await login(page, EMAIL, PASSWORD);
  await page.context().storageState({ path: "e2e/.auth/user.json" });
});
