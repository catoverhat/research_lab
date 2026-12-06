"use client";

import { ContrastIcon } from "./icons";
import { Button } from "@/shared/ui/button";

/** Switches light/dark and remembers it in a cookie the root layout reads (no flash on load). */
export function toggleTheme() {
  // biome-ignore lint/style/noRestrictedGlobals: the theme class lives on <html>, outside the React tree.
  const root = document.documentElement;
  const dark =
    root.classList.contains("dark") ||
    (!root.classList.contains("light") &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  const next = dark ? "light" : "dark";
  root.classList.remove("light", "dark");
  root.classList.add(next);
  const secure = location.protocol === "https:" ? "; secure" : "";
  // biome-ignore lint/style/noRestrictedGlobals lint/suspicious/noDocumentCookie: the server reads this cookie to paint the theme with no flash; the Cookie Store API is not in every browser.
  document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax${secure}`;
}

export function ThemeToggle() {
  return (
    <Button
      type="button"
      variant="secondary"
      className="px-3"
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro / oscuro"
      onClick={toggleTheme}
    >
      <ContrastIcon />
    </Button>
  );
}
