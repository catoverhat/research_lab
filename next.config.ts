import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md already says, in Spanish, to read node_modules/next/dist/docs/ before using a Next
  // API; without this, `next dev` started by an agent appends the same rule in English.
  agentRules: false,
  experimental: {
    // Its upgrade block in AGENTS.md is separate from agentRules. Upgrades come from Dependabot,
    // and security advisories from `pnpm audit` in the CI.
    agentUpgrade: false,
  },
  // tsc fails on a link or redirect to a route that does not exist.
  typedRoutes: true,
  // Tailwind as a Turbopack loader (Next 16.5 docs); PostCSS is only for webpack or Rspack.
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default nextConfig;
