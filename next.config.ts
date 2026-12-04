import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md already says, in Spanish, to read node_modules/next/dist/docs/ before using a Next
  // API; without this, `next dev` started by an agent appends the same rule in English.
  agentRules: false,
};

export default nextConfig;
