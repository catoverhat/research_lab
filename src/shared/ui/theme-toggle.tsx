"use client";

import { ContrastIcon } from "./icons";

/** Switches light/dark and remembers it in a cookie the root layout reads (no flash on load). */
export function toggleTheme() {
  const root = document.documentElement;
  const dark =
    root.classList.contains("dark") ||
    (!root.classList.contains("light") &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  const next = dark ? "light" : "dark";
  root.classList.remove("light", "dark");
  root.classList.add(next);
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax${secure}`;
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      className="btn btn-secondary px-3"
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro / oscuro"
      onClick={toggleTheme}
    >
      <ContrastIcon />
    </button>
  );
}
