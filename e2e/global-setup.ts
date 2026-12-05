import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

// Once per run, before the workers start: an empty list of changed screenshots.
export default function globalSetup() {
  const dir = process.env.E2E_SCREENSHOTS;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  rmSync(join(dir, "changed.txt"), { force: true });
}
