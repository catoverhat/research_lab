# Arquitectura

## Componentes

```mermaid
flowchart LR
  UI["Next.js App Router<br/>(fase 3+)"] -->|supabase-js + RLS| SB[(Supabase<br/>Postgres · Auth · Storage)]
  SB -->|v_research_context JSON| AI["IA: ChatGPT / Claude<br/>(fase 5)"]
  GH["GitHub Actions<br/>keepalive"] -->|rpc/keepalive| SB
```

- **Supabase es la fuente central.** Guarda los datos estructurados, las fotos y etiquetas (Storage) y los usuarios (Auth). Los cálculos viven en vistas SQL.
- **Next.js (fase 3 en adelante, última versión estable).** App Router, TypeScript y Tailwind. Los formularios son nativos con Server Actions, y Zod valida en el servidor. Los componentes compartidos siguen la anatomía de shadcn/ui, no sus componentes, adaptada a nuestros tokens, y Base UI (`@base-ui/react`) da el comportamiento que el HTML no da (ver «Anatomía de un componente compartido» en `CLAUDE.md`); React Hook Form se añade cuando un formulario lo necesite. Tipos generados en `src/shared/database/database.types.ts`. Las clases con variantes se componen con class-variance-authority (`cva`), y se unen con `cn` (`cx` más tailwind-merge).
- **Gráficas (fase 4)**, en `src/shared/charts/`, siguiendo la skill de visualización de datos:
  - Recharts para las interactivas: líneas en el tiempo y barras agrupadas, con detalle al pasar el cursor y con teclado.
  - SVG propio, renderizado en el servidor, para la escala de puntos del informe (media, rango y mancuerna frente a la referencia), porque se imprime tal cual.
  - Paleta en `palette.ts`, validada con el script de la skill.
  - Cada gráfica va con su tabla, nunca con dos ejes y con un máximo de 4 series.
- **IA (fase 5).** Se empieza por lo más simple: exportar el JSON de `v_research_context` y adjuntarlo a la conversación. Después, si hace falta, el servidor MCP oficial de Supabase en modo solo lectura y limitado al proyecto: `https://mcp.supabase.com/mcp?project_ref=<ref>&read_only=true&features=database`.

No hacen falta pgvector ni RAG: los datos son estructurados y SQL los compara con precisión.

## Entornos

| Entorno | Qué es | Cómo se toca |
|---------|--------|--------------|
| Local | Stack de Supabase en Docker (`project_id = research_lab`) | `pnpm supabase:*` (local es el destino por defecto del CLI v3) |
| Hosted | Proyecto propio de Supabase, plan Free | `--remote`, siempre después de un dry-run y con aprobación |
| Producción (app) | Vercel Hobby, proyecto `research-lab-catoverhat`, conectado al repo: cada push a `main` publica `https://research-lab-catoverhat.vercel.app` | Variables de producción: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `ENABLE_EXPERIMENTAL_COREPACK=1` (para usar el pnpm de `packageManager`). Los previews no tienen variables (sin ellas el build falla en `src/shared/supabase/config.ts`), así que `vercel.json` solo despliega `main` (`git.deploymentEnabled`). Cada PR la valida la CI |

Auth en hosted (aplicado el 2026-11-27): `site_url` y redirecciones al dominio de producción, registro y login anónimo desactivados, y passkeys con RP ID `research-lab-catoverhat.vercel.app`. Cambiar ese dominio invalida las passkeys registradas.

Auth (herramienta personal): solo login, con email y contraseña o con passkey. El registro y el inicio de sesión anónimo están desactivados, y las cuentas se crean desde el dashboard. Las passkeys son las nativas de Supabase Auth (beta, `signInWithPasskey` y `registerPasskey`), sin código WebAuthn propio. Captcha Turnstile (`SUPABASE_AUTH_CAPTCHA_SECRET`). Rotación de refresh tokens activada. Sin confirmación de email.

## Frontend

```
src/
  app/          rutas finas: leen datos y componen secciones
  core/         núcleo común: auth, projects, products (con precios)
  modules/food/ módulo de alimentos: formulations, experiments
  modules/tools/ módulo de herramientas (evaluaciones, inventario)
  modules/knowledge/ módulo de conocimiento (preguntas, afirmaciones, opciones)
  shared/       clientes de Supabase, helpers de formularios, formato y UI base
  proxy.ts      refresca la sesión y redirige a /login
```

### Dependencias entre carpetas

| Carpeta | Puede importar de |
|---|---|
| `shared/` | solo `shared/` |
| `core/<x>/` | `shared/` y él mismo, nunca otra carpeta de `core` |
| `modules/<x>/` | `shared/`, `core/` y él mismo, nunca otro módulo |
| `app/` | todo lo anterior |

Nadie importa de `app/`. Entre carpetas se importa con el alias `@/`, no con `../../`. Lo hace cumplir Biome (`biome.jsonc`, `noRestrictedImports` por carpeta), así que **una carpeta nueva en `core/` o en `modules/` necesita su override en `biome.jsonc`**, o quedaría sin frontera.

- Cada página y cada Server Action llama a `requireUser()`. El proxy no basta como control, y el RLS hace el resto.
- Los datos van por Server Actions con el cliente del usuario, así que nunca se usa la clave secreta. Solo las passkeys usan el cliente del navegador, porque necesitan `navigator.credentials`.
- Un campo vacío se guarda como `null`, nunca como `""` ni `0` (`src/shared/forms.ts`).
- Un precio solo se añade o se anula con su motivo (`addPrice`, `voidPrice`): no hay acción de editar ni de borrar, y la base tampoco las deja. Antes de guardar uno que es más del doble o menos de la mitad del último válido, la pantalla pregunta. Una receta con experimentos realizados muestra la composición congelada y ofrece "Crear versión nueva", que copia la receta y sus ingredientes a `version + 1`.
- Un proveedor nace al poner su nombre en un precio. La pantalla «Proveedores» (`/products/suppliers`, desde Productos) lo renombra, lo borra si no tiene precios y une uno mal escrito con el bueno (`mergeSuppliers`, que llama a `merge_suppliers`: mueve sus precios y lo borra en una transacción). Un proyecto se borra solo si está vacío (`deleteProject`; la base lo impide si tiene datos) y su clave no se reutiliza; archivar sigue siendo lo normal para uno que ya no se usa.

## Módulos

La plataforma no es solo para alimentos. Cualquier investigación para decidir con evidencia (optimizar una receta, elegir qué comprar) usa el mismo **núcleo común**, y cada tipo de investigación añade su **módulo**:

| | Qué incluye | Estado |
|---|---|---|
| Núcleo común | Proyectos (con clave y áreas), productos, proveedores, historial de precios, fuentes, hipótesis (se crean y editan desde la app, y se congelan al probarlas), hallazgos, adjuntos, informes, exportación para IA y notas de excepción | Hecho |
| Alimentos | Nutrición, formulaciones versionadas, experimentos sobre recetas, evaluación sensorial | Hecho (caso: chocolate) |
| Herramientas | Validar cualquier dependencia (repos, paquetes, librerías, apps, servicios, skills, plugins, servidores MCP, agentes, acciones de GitHub) frente a lo que ya se usa: catálogo, repositorios propios, evaluaciones con comprobaciones (criterio, resultado, base y evidencia), recomendación y decisión, adopciones e inventario | Base de datos y pantallas hechas (caso: `elementalsouls/Claude-BugHunter`). Crear o editar herramientas, comprobaciones y adopciones: por scripts, no desde la app |
| Conocimiento | Investigar para decidir a partir de teoría, pruebas y experiencia: preguntas con afirmaciones (base, fuente y fecha), opciones, recomendación, decisión, aplicación y resultado. Clave `CON` | En construcción (caso: UX de Research Lab) |
| Compras | Especificaciones técnicas por producto (atributo, valor, unidad y fuente) y experimentos sobre un producto (p. ej. medir el ruido de un abanico). El tipo de proyecto ya existe: `research_projects.module` (`food` o `tools`) muestra solo las pestañas que aplican, y compras añadirá su valor | Futuro |
| Común a todos, futuro | Matriz de decisión: criterios con peso y dirección ("menos ruido es mejor"), puntuaciones y ranking ponderado. También sirve al chocolate (su índice de calidad propuesto) | Futuro |

- **Una sola plataforma, no un proyecto por tema.** El plan Free admite 2 proyectos activos por organización, y un proyecto aparte duplicaría login, keepalive, frontend e integración con IA.
- **Los módulos futuros se construyen con su primer caso real**, como el chocolate: los datos reales definen el esquema. Todo lo nuevo es aditivo (tablas y columnas nuevas), así que no obliga a rehacer nada.
- **El frontend (fase 3) se organiza por núcleo y módulos.** No debe quedar escrito alrededor del chocolate.

## Decisiones

- **Propiedad por fila, sin roles.** Es una herramienta personal. Si algún día se comparte un proyecto, se añadirían miembros por proyecto y FK compuestas (ver `database-design.md`).
- **Sin backend propio (NestJS).** RLS, vistas y Server Actions bastan.
- **El diseño de los datos está en** [database-design.md](database-design.md).
