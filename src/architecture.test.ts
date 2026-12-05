import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Biome replaces the options of a rule in each override, so an override that misses a boundary loses it
// without a warning. This checks that biome.jsonc has a complete override for every folder (docs/architecture.md).
type Pattern = { group: string[]; message?: string };
type Override = {
  includes: string[];
  linter?: {
    rules?: {
      style?: {
        noRestrictedImports?: {
          options?: { paths?: Record<string, string>; patterns?: Pattern[] };
        };
      };
    };
  };
};

const src = import.meta.dirname;
// Whole-line `//` comments only; a trailing comment would make JSON.parse fail, which is the signal to move it.
const readOverrides = (): Override[] =>
  JSON.parse(
    readFileSync(join(src, "..", "biome.jsonc"), "utf8")
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("//"))
      .join("\n"),
  ).overrides;

const folders = (parent: string) =>
  readdirSync(join(src, parent), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

/** What each folder must forbid: everything it may not import, with itself excepted. */
const expectations = () => [
  {
    dir: "src/shared",
    lucide: true,
    forbidden: ["@/core/**", "@/modules/**", "@/app/**"],
  },
  ...folders("core").map((x) => ({
    dir: `src/core/${x}`,
    lucide: true,
    forbidden: [
      "@/modules/**",
      "@/app/**",
      "@/core/**",
      `!@/core/${x}`,
      `!@/core/${x}/**`,
    ],
  })),
  ...folders("modules").map((x) => ({
    dir: `src/modules/${x}`,
    lucide: true,
    forbidden: [
      "@/app/**",
      "@/modules/**",
      `!@/modules/${x}`,
      `!@/modules/${x}/**`,
    ],
  })),
];

function problems(overrides: Override[]): string[] {
  const found: string[] = [];
  const optionsOf = (o: Override) =>
    o.linter?.rules?.style?.noRestrictedImports?.options;
  const check = (
    label: string,
    o: Override | undefined,
    forbidden: string[],
    lucide: boolean,
  ) => {
    const options = optionsOf(o ?? { includes: [] });
    if (!o || !options)
      return found.push(`${label}: no override with noRestrictedImports`);
    if (lucide && !options.paths?.["lucide-react"])
      found.push(`${label}: lucide-react is not restricted`);
    if (!lucide && options.paths?.["lucide-react"])
      found.push(`${label}: lucide-react must be allowed here`);
    const groups = (options.patterns ?? []).flatMap((p) => p.group);
    if (!groups.includes("../**"))
      found.push(`${label}: "../**" is not forbidden`);
    for (const g of forbidden)
      if (!groups.includes(g))
        found.push(`${label}: "${g}" is not in the patterns`);
  };
  for (const { dir, lucide, forbidden } of expectations()) {
    check(
      dir,
      overrides.find((o) => o.includes.includes(`${dir}/**`)),
      forbidden,
      lucide,
    );
  }
  // icons.tsx is the one place that imports lucide-react, and it follows the rest of shared.
  check(
    "src/shared/ui/icons.tsx",
    overrides.find((o) => o.includes.includes("src/shared/ui/icons.tsx")),
    ["@/core/**", "@/modules/**", "@/app/**"],
    false,
  );
  return found;
}

test("every folder of core, modules and shared has a complete override in biome.jsonc", () => {
  assert.deepEqual(problems(readOverrides()), []);
});

test("an incomplete override is detected", () => {
  const find = (overrides: Override[], dir: string) =>
    overrides.find((o) => o.includes.includes(`${dir}/**`))!;
  const mutate = (change: (overrides: Override[]) => void) => {
    const overrides = readOverrides();
    change(overrides);
    return problems(overrides);
  };
  const options = (overrides: Override[], dir: string) =>
    find(overrides, dir).linter!.rules!.style!.noRestrictedImports!.options!;

  assert.match(
    mutate(
      (o) => delete options(o, "src/core/areas").paths!["lucide-react"],
    ).join("\n"),
    /core\/areas: lucide-react is not restricted/,
  );
  assert.match(
    mutate((o) => (options(o, "src/modules/food").patterns = [])).join("\n"),
    /modules\/food: "..\/\*\*" is not forbidden/,
  );
  assert.match(
    mutate((o) => (find(o, "src/core/auth").includes = [])).join("\n"),
    /core\/auth: no override/,
  );
  assert.match(
    mutate((o) => (options(o, "src/shared").patterns![0]!.group = [])).join(
      "\n",
    ),
    /shared: "@\/core\/\*\*" is not in the patterns/,
  );
});
