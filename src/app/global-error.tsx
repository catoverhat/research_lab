"use client";

// Replaces the root layout, so it gets no globals.css, fonts or theme cookie: only inline styles.
// `color-scheme: light dark` makes the browser follow the system theme for text, page and buttons.
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="es-DO" style={{ colorScheme: "light dark" }}>
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          maxWidth: "40rem",
          margin: "0 auto",
          padding: "1.5rem 1rem",
          lineHeight: 1.5,
        }}
      >
        <title>Error · Research Lab</title>
        <main role="alert">
          <h1>No se pudo cargar Research Lab</h1>
          <p>
            Algo falló al preparar la página. Reintenta; si sigue igual, vuelve
            a Proyectos.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: "2.75rem", padding: "0 1rem" }}
          >
            Reintentar
          </button>{" "}
          {/* A plain <a>: after a root failure a full reload is what we want. */}
          <a href="/">Ir a Proyectos</a>
        </main>
      </body>
    </html>
  );
}
