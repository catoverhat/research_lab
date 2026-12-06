# Research Lab

Plataforma para investigar y decidir con evidencia: optimizar recetas (precio, calidad, sabor, nutrición) y, en el futuro, comparar productos antes de comprarlos. El primer caso es el chocolate caliente estilo español. Visión: [docs/vision.md](docs/vision.md). Módulos: [docs/architecture.md](docs/architecture.md).

## Requisitos

- Node 24 y pnpm 12 (`corepack enable`)
- Docker Desktop (solo para la base local)

## Uso

```powershell
pnpm install
pnpm supabase:start          # stack local en Docker, sin los servicios que la app no usa (CLAUDE.md)
pnpm supabase:db:reset:local # recrea la base local desde las migraciones
pnpm supabase:test:local     # tests pgTAP (RLS, vistas, bloqueo de recetas)
pnpm supabase:types          # regenera src/shared/database/database.types.ts
pnpm typecheck
pnpm lint                    # Biome: formato (80 columnas), reglas de React, Next y accesibilidad, y fronteras entre carpetas
pnpm format                  # Biome: formatea todo el repo
pnpm knip                    # archivos, exportaciones y dependencias sin uso
pnpm test                    # tests unitarios (node --test)
pnpm dev                     # app en http://localhost:3000
pnpm supabase:stop
```

### Frontend en local

1. Copia `.env.example` a `.env.local` con la URL y la clave publicable de `pnpm supabase:status`.
2. Crea `supabase/.env` con la clave secreta de prueba de Turnstile (está en `.env.example`) y reinicia el stack.
3. El registro está desactivado. Crea un usuario con la API de administración local o desde Studio (`http://127.0.0.1:54323`, Authentication), con el email confirmado.
4. Abre `http://localhost:3000`, no `127.0.0.1`: las passkeys necesitan un dominio.

### Prueba de punta a punta

`pnpm test:e2e` usa la app como una persona, con [Playwright](https://playwright.dev) en Edge sin ventana y con un autenticador de passkeys virtual. Prueba el login, los productos y precios, las versiones de receta, los experimentos, las herramientas, los proyectos y las passkeys, y deja los datos como estaban. La única excepción es una fuente comercial de prueba (`example.com`) por cada ejecución. Además analiza con axe-core cada pantalla que captura, contra el objetivo de accesibilidad de `docs/design/DESIGN.md` (WCAG 2.2, nivel AA), y con el detector de [Impeccable](https://github.com/pbakaus/impeccable) (calidad de diseño fuera de WCAG: largo de línea, cajas dentro de cajas, texto apretado…, sin telemetría), y falla si alguno encuentra algo.

Las pruebas están en `e2e/`, un archivo por área (`products`, `food`, `tools`, `projects`, `auth`, `account`). Los archivos corren a la vez, cada uno en su proceso, y cada uno borra lo que crea. Los comunes (login, accesibilidad, capturas, versión móvil) están en `e2e/fixtures.ts`.

Necesita:
- el stack local con los datos del chocolate importados (`research/chocolate/import.mjs`), porque usa un experimento realizado;
- el usuario local `local@research-lab.test` con la contraseña `local-dev-password`, u otro indicado con `E2E_EMAIL` y `E2E_PASSWORD`. Las pruebas de `account` crean y borran su propio usuario con la clave secreta del stack local (`supabase status`).

La prueba compila y arranca su propia app en `http://localhost:3001` (no usa la de `pnpm dev`, en el 3000); si el 3001 está ocupado, falla. Necesita Edge instalado.

```bash
pnpm test:e2e                       # todo
pnpm test:e2e products              # un archivo; también food, tools, projects, auth, account
pnpm test:e2e -g "passkey"          # las pruebas cuyo título contiene el texto
pnpm test:e2e --trace on            # guarda una traza de cada prueba en test-results/
```

Cuando una prueba falla, Playwright deja en `test-results/` una descripción de la página (`error-context.md`). Con `E2E_SCREENSHOTS=<carpeta>` guarda capturas de página completa de las pantallas revisadas, para mirarlas a ojo, y apunta en `changed.txt` solo las que cambiaron desde la ejecución anterior.

Despliegue y reglas: [CLAUDE.md](CLAUDE.md). Modelo de datos: [docs/database-design.md](docs/database-design.md).
