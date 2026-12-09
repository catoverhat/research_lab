// Loads made-up data (research/mock/tools.sql) into a separate LOCAL account, so screens can be tried
// with varied cases without touching the real research. Running it again starts clean: it deletes the
// account, and with it everything the account owns.
//
//   node research/mock/load.mjs
//
// Then sign in at http://localhost:3000 as mock@research-lab.test / local-dev-password.
import { execFileSync, execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const EMAIL = "mock@research-lab.test";
const PASSWORD = "local-dev-password";

// `supabase status` may print notices before the JSON; it only knows the local stack.
const out = execSync("pnpm exec supabase status -o json", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});
const status = JSON.parse(out.slice(out.indexOf("{")));
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(status.API_URL)) {
  throw new Error(`not the local stack: ${status.API_URL}`);
}
const admin = createClient(status.API_URL, status.SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: list, error: listError } = await admin.auth.admin.listUsers({
  perPage: 1000,
});
if (listError) throw listError;
const old = list.users.find((u) => u.email === EMAIL);
if (old) {
  const { error } = await admin.auth.admin.deleteUser(old.id);
  if (error) throw error;
}
const { data, error } = await admin.auth.admin.createUser({
  email: EMAIL,
  password: PASSWORD,
  email_confirm: true,
});
if (error) throw error;

const sql = join(tmpdir(), "research-lab-mock.sql");
execFileSync(
  "node",
  ["research/run-as-owner.mjs", data.user.id, "research/mock/tools.sql", sql],
  { stdio: "inherit" },
);
// Without --remote, the CLI only writes to the local stack.
execSync(`pnpm exec supabase db query --file "${sql}"`, { stdio: "inherit" });
console.log(`Loaded. Sign in as ${EMAIL} / ${PASSWORD}`);
