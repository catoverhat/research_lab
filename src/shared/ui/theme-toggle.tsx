"use client";

/** Switches light/dark and remembers it in a cookie the root layout reads (no flash on load). */
export function ThemeToggle() {
  return (
    <button
      type="button"
      className="btn btn-secondary px-3"
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro / oscuro"
      onClick={() => {
        const root = document.documentElement;
        const dark = root.classList.contains("dark") || (!root.classList.contains("light") && matchMedia("(prefers-color-scheme: dark)").matches);
        const next = dark ? "light" : "dark";
        root.classList.remove("light", "dark");
        root.classList.add(next);
        const secure = location.protocol === "https:" ? "; secure" : "";
        document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax${secure}`;
      }}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor" />
      </svg>
    </button>
  );
}
