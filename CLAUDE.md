# CLAUDE.md

## Proyecto

Research Lab es una plataforma para investigar y decidir con evidencia: productos, precios, fuentes, hipótesis, experimentos y hallazgos, con un módulo por tipo de investigación (alimentos, herramientas y conocimiento ahora; compras en el futuro, ver [docs/architecture.md](docs/architecture.md)). El primer caso es el chocolate caliente estilo español. Supabase es la fuente central de datos.

Lee antes de trabajar:
- [docs/vision.md](docs/vision.md): para qué es el proyecto y cómo ha cambiado. Si cambia el rumbo, añade una fila a su "Evolución".
- [docs/requirements.md](docs/requirements.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/database-design.md](docs/database-design.md) (obligatorio antes de tocar el esquema)
- [docs/implementation-plan.md](docs/implementation-plan.md) (fase actual)
- [docs/glossary.md](docs/glossary.md): los términos del dominio. Úsalos igual en la UI, el código y los documentos.
- [docs/scales.md](docs/scales.md): qué escala responde cada pregunta (agrado, ajuste, decisión). Léelo antes de tocar la evaluación sensorial.
- [docs/examples.md](docs/examples.md): un ejercicio completo por tipo de investigación (inventado, no son datos).
- [docs/nomenclature.md](docs/nomenclature.md): claves de proyecto y áreas, y por qué se eligieron. Léelo antes de crear un área o un tipo de proyecto.
- [docs/design/stitch.md](docs/design/stitch.md): cómo sacar de Stitch (por MCP) el mejor resultado con el menor gasto de tokens. Léelo antes de cualquier ronda con Stitch y, al terminarla, añade lo aprendido, diciendo si se comprobó (decidido por el usuario el 2026-12-08).

## Forma de trabajar

Principios tomados de [ub-mode](https://github.com/unclebob/ub-mode) que este proyecto aplica:
- Una regla vive en un solo sitio. Si protege los datos, ese sitio es la base (check, trigger o función), y la app solo la muestra.
- Que lo ilegal no se pueda escribir: modela el dominio con restricciones, no con avisos.
- Una operación de varios pasos va en una sola transacción (una función SQL), para que un fallo a mitad no deje nada a medias.
- Para una regla nueva de la base, escribe antes el test pgTAP y míralo fallar por la razón esperada.
- Prueba el comportamiento que ve la persona usuaria, no la implementación.
- Arregla la causa, no el síntoma.
- El agente no hace commit ni push (decidido por el usuario el 2026-12-02), salvo que el usuario se lo pida. Deja los cambios sin confirmar para que el usuario los revise en git y, al terminar, propone el mensaje según «Commits». El usuario hace el commit y decide cuándo publicar.

## Commits

Formato de [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/) con las siete reglas de [Chris Beams](https://cbea.ms/git-commit/), adaptadas (decidido por el usuario el 2026-12-03).

```text
tipo(ámbito): descripción en imperativo

Why: el problema que resuelve y por qué de esta forma.

What:
- lo que cambió, por pieza o por archivo.

Verificado: las pruebas y comprobaciones que se ejecutaron, y las que no.

Refs: ALI-1
Co-Authored-By: … (solo si lo escribió un agente)
```

- **Asunto:**
  - `tipo(ámbito): descripción`, en inglés, como el historial.
  - En imperativo: completa «If applied, this commit will …» (`add`, `fix`, `remove`; no `added` ni `adding`).
  - Minúscula tras los dos puntos y sin punto final. Beams pide mayúscula inicial, pero aquí la primera palabra es el tipo, como en los ejemplos de Conventional Commits.
  - Hasta 72 caracteres en total; mejor cerca de 50. Si cuesta resumirlo, seguramente son dos commits.
- **Tipos:**

  | Tipo | Cuándo |
  |---|---|
  | `feat` | Algo nuevo para la persona usuaria: una pantalla, una regla o un tipo de dato |
  | `fix` | Corrige un fallo que ve la persona usuaria |
  | `docs` | Solo documentación |
  | `refactor` | Cambia el código sin cambiar el comportamiento |
  | `perf` | Más rápido o más ligero, sin cambiar el comportamiento |
  | `test` | Solo pruebas |
  | `style` | Solo formato, sin cambio de código |
  | `build` | Dependencias y configuración de compilación |
  | `ci` | Workflows de GitHub |
  | `chore` | Lo demás que no toca la app: agentes, skills, despliegue |

- **Ámbito** (opcional): un sustantivo con la parte que cambia, como `db`, `projects`, `tools`, `food`, `ui`, `agents`, `design`, `deploy` o `e2e`. Uno solo: si el cambio toca varias, la principal.
- **Cuerpo:** tras una línea en blanco, con líneas de hasta 72 caracteres. Explica qué y por qué, no cómo (eso lo dice el código), con `Why:`, `What:` y `Verificado:`. `Verificado:` es obligatoria.
- **Pies** (al final, tras una línea en blanco):
  - `Refs: ALI-1` cuando el cambio afecta a los datos de un proyecto de investigación (ver [docs/nomenclature.md](docs/nomenclature.md)).
  - `BREAKING CHANGE: …`, o `!` antes de los dos puntos, si rompe algo existente: borra datos o cambia su sentido, o cambia una URL o un contrato.
  - `Co-Authored-By:` cuando lo escribe un agente.
- **Un commit, un cambio lógico:** la migración va con sus tests, tipos y documentos; las pantallas, aparte. Cada commit pasa `pnpm typecheck`, `pnpm lint`, `pnpm knip`, `pnpm test` y `pnpm build`. La CI (`.github/workflows/ci.yml`) lo repite en cada push a `main` y en cada PR, junto con `pnpm audit` y los tests pgTAP; la e2e sigue siendo local.
- Lo que nunca se confirma está en «Supabase». En Windows, el mensaje va en un archivo con `git commit -F` (ver «Terminales en Windows»).

## Alcance actual

Fases 3 (frontend: auth y CRUD) y 4 (experimentación y análisis: informe de experimento, comparador y gráficas) publicadas en Vercel. El rediseño visual con Stitch (4b) está publicado: el sistema visual, en [docs/design/DESIGN.md](docs/design/DESIGN.md); las pantallas de referencia, en `docs/design/stitch/` (no se copian a la app). **No** construyas integración con IA (fase 5) hasta que el plan lo indique. No añadas dependencias que la fase actual no necesite. Las gráficas siguen la skill de visualización de datos (`dataviz`): cárgala antes de tocar `src/shared/charts/`.

Versiones: usa siempre la última versión estable de cada herramienta y dependencia (Next.js, Supabase CLI, TypeScript, pnpm…). Antes de subir una versión mayor, lee su guía oficial de migración. Dependabot (`.github/dependabot.yml`) abre cada semana un PR con las menores y los parches, y uno aparte por cada mayor; la CI los valida.

## Frontend

- Estructura en [docs/architecture.md](docs/architecture.md#frontend): `core/` (núcleo común), `modules/<tipo>/` (alimentos) y `shared/`. Nada específico del chocolate en el código.
- Estilos: solo los tokens de `src/app/globals.css`, que salen de [docs/design/DESIGN.md](docs/design/DESIGN.md) (`text-on-surface-variant`, `bg-surface-container-low`…). La paleta por defecto de Tailwind está desactivada: una clase como `text-gray-600` no pinta nada. Un color nuevo se añade primero al `DESIGN.md`, con su pareja oscura. La accesibilidad sigue el objetivo de su sección [«Accessibility»](docs/design/DESIGN.md#accessibility) (WCAG 2.2, nivel AA).
- El estilo va en el elemento, con utilidades y variantes de Tailwind. Se diseña primero para el móvil: lo que solo vale en escritorio lleva `sm:` (`sm:whitespace-nowrap`), y lo que no se imprime, `print:hidden`. `globals.css` guarda los tokens, los estilos base de los elementos y las clases compartidas que aún no son componente (`.card`, `.notice`, `.nav-link`…). No añadas reglas que choquen con una utilidad, y nunca uses `!important`: si una regla global tiene que ganarle a una utilidad, la que está mal es la utilidad.
- Las clases se unen y se condicionan con `cn` (`src/shared/ui/cn.ts`): une como `cx` de [class-variance-authority](https://cva.style) y, con tailwind-merge, resuelve los choques (`px-4` + `px-2` deja `px-2`). Nunca con plantillas de texto ni con `join`. Biome no deja importar `cx` fuera de `cn.ts`.
- Un mismo marcado con sus clases que se repite en varias pantallas va en un componente de `src/shared/ui/` (o del módulo, si solo lo usa ese módulo), como `Table`, `Button`, `Badge` o `Label`. «Sin abstracciones de más» quiere decir no inventarlas para un solo uso, no evitar un componente cuando la repetición ya existe. Lo que se comparte es el componente, no una constante ni una función de clases suelta (como eran `badgeClass` y `labelClass`).
- **Anatomía de un componente compartido** (decidido por el usuario el 2026-12-06). De shadcn/ui se toma la anatomía, no sus componentes. Uno suyo se copia y se adapta solo si es complejo, ya está resuelto y de verdad hace falta (un combobox, un calendario), para no rehacerlo. La anatomía es una guía que se adapta a lo que el componente necesita: si hace falta una versión de servidor y otra de cliente, se hacen las dos, en el mismo archivo si se puede. `Button` (`src/shared/ui/button.tsx`) es el ejemplo:
  - un componente por archivo, con exportación nombrada (o los que comparten variantes, como un botón y su versión de cliente);
  - las clases en un `cva` (`buttonVariants`) con `variants` y `defaultVariants`; las props de variante, con el tipo `VariantProps<typeof buttonVariants>`;
  - el `className` de quien lo usa, el último, unido con `cn`: así gana si choca;
  - pasa las props del elemento nativo (`...props`, tipadas con `ComponentProps<"button">` o las del primitivo);
  - `data-slot="button"` en el elemento raíz: sirve para dar estilo según el contexto y como selector estable en la e2e;
  - para dar su aspecto a otro elemento (un enlace con aspecto de botón, un `dt` con el de `Label`) se exportan sus variantes y se aplican a ese elemento: `className={buttonVariants({ variant: "secondary" })}`. Nada de props `as` ni conversiones de tipo. Las variantes se exportan solo si alguien las usa;
  - lo que el HTML ya hace bien se queda nativo y de servidor: `Button` es un `<button>` y no envía JavaScript. El comportamiento que el HTML no da (menús, diálogos, selects, un botón que sigue enfocable mientras envía) sale de un primitivo de Base UI (`@base-ui/react`), no hecho a mano: por eso `SubmitButton` (`src/shared/ui/form.tsx`) usa el botón de Base UI con las mismas `buttonVariants`. Antes de usar un primitivo, lee su documentación en `node_modules/@base-ui/react/docs/react/`;
  - `"use client"` solo donde hace falta, porque la directiva impide que una página de servidor llame a las variantes del archivo (`buttonVariants()` fallaría). El primitivo de Base UI ya es de cliente y no la exige en quien lo envuelve; un hook (`useFormStatus`) sí, y entonces el componente va en un archivo de cliente, como `SubmitButton`. Un componente solo visual (`Badge`, `Label`) es de servidor;
  - solo tokens de `DESIGN.md` y nunca `!important`. Si se copia un componente de shadcn, se cambian sus tokens (`primary-foreground`, `muted`, `destructive`) por los nuestros y se quitan sus `!`.
  - Si algún día la app tiene CSP, los componentes de Base UI que insertan `<style>` necesitan su nonce (`CSPProvider`).
- Tablas: con `Table`, `Row`, `RowTitle` y `Cell` de `src/shared/ui/table.tsx`. En escritorio, un marco que se desplaza con la primera columna fija; en el móvil, una tarjeta por fila: `RowTitle` es el título y cada `Cell` lleva `label` = su columna, salvo la de acciones. La excepción es una lista de pares nombre-valor sin cabecera (como la nutrición de la receta), que queda como `<table>` simple.
- Un campo de formulario va en `Field` (`src/shared/ui/form.tsx`). Dentro lleva un `Input`, `Select` o `Textarea` del mismo archivo, nunca el elemento nativo: el `id` (al que apunta la etiqueta), `aria-describedby` (ayuda y error) y `aria-invalid` los pone Base UI; por contexto solo les llegan de `Field` el `aria-label` y la ref con la que lee sus restricciones. `Field` no clona a su hijo, porque un control que llega desde un componente de servidor puede no estar resuelto todavía. `Field` se apoya en el `Field` de Base UI y `ActionForm` en su `Form`, que apaga la burbuja del navegador (decidido por el usuario el 2026-12-08): al enviar se comprueban las restricciones nativas (`required`, `min`, `step`, `maxLength`, `type`), el foco va al primer campo con error y cada fallo sale junto a su campo con un mensaje propio en español que dice qué hacer, no «inválido» (`nativeMessage`, en `field-messages.ts`, con sus pruebas); luego se revalida al cambiar. Lo que `min` no dice («mayor que 0») va con `positive` en `Field`. Los errores del servidor salen en el mismo sitio. Los controles de fila (renombrar un área, la cantidad de un ingrediente) también van en `Field`, con `className` y `labelClassName` para su disposición, y con su `aria-label` o `label` de siempre; ningún `input` con restricciones queda fuera, porque sin la burbuja no se comprobaría.
- Un campo se nombra con `label` o, si el diseño no muestra etiqueta, con `aria-label`: uno de los dos, lo exige el tipo `FieldName` (decidido por el usuario el 2026-12-05). El placeholder no es un nombre.
- Borrar o quitar algo se hace siempre con `DeleteButton` (`src/shared/ui/form.tsx`): obliga a escribir la pregunta de confirmación y da a todos el mismo aspecto. La única excepción son las passkeys, que se borran desde el navegador y preguntan con su propio `confirm`; y anular un precio, que no es borrarlo y va con `VoidPriceButton` (`src/core/products/void-price-button.tsx`), que pide el motivo; y unir un proveedor mal escrito con el bueno, que tampoco es un borrado simple y va con `MergeSupplierButton` (`src/core/products/merge-supplier-button.tsx`), que pide el proveedor bueno.
- Las migas de pan, siempre con `Breadcrumb` (`src/shared/ui/breadcrumb.tsx`): el camino completo desde la raíz (`Proyectos` o `Productos`) y la pantalla actual. Un proyecto se nombra por su clave (`ALI-1`) cuando es un tramo anterior; en su propia página, por su título, porque la clave ya va encima. El tramo del proyecto lleva a la sección de la que viene la pantalla (`#recetas`, `#experimentos` o `#evaluaciones`), y su nombre accesible lo dice empezando por la clave (`aria-label` «ALI-1, sección Recetas del proyecto»).
- Iconos: solo los de `src/shared/ui/icons.tsx` (lucide-react). Un icono nuevo se añade ahí, con el nombre de lo que significa en la app; nunca se importa lucide en otro sitio.
- Enlaces internos: solo con `Link` de `src/shared/ui/link.tsx`; Biome no deja importar `next/link` en otro sitio. Con un formulario sucio, `Link` y «Salir» preguntan antes de salir. Lleva `warnUnsaved` en su `ActionForm` todo formulario con texto libre (un `Textarea`), la evaluación sensorial y la captura con fotos (que marca sucio con `setDirty`); los de campos cortos, no. Límite: el botón Atrás o Adelante del navegador y el gesto de volver en el móvil no se pueden bloquear con el App Router de esta versión (no hay API); los envíos de `next/form` y los `redirect` tampoco pasan por la guarda.
- El linter y formateador es Biome (`biome.jsonc`): reglas de React, Next y accesibilidad, las fronteras entre carpetas (ver `docs/architecture.md`), iconos solo de `icons.tsx` y nada de `document`. Un hook de Claude Code lo pasa tras cada edición. Una excepción va con `biome-ignore` y su motivo, nunca desactivando la regla en todo el proyecto. El formato no se discute: lo pone Biome.
- La e2e pasa en cada captura el detector de diseño de Impeccable (`impeccable`, fijado en `package.json`; sin la skill ni sus hooks, y con `DO_NOT_TRACK=1`). Un falso positivo se exime en su elemento con `data-impeccable-ignore="<regla>"` y un comentario con el motivo (como el marco de `Table`). Si el hallazgo es de la página entera (un menú abierto que la tapa), se exime en esa captura con `shot(page, nombre, { waive: ["<regla>"] })`, también con el motivo. Nunca se apaga una regla en todo el proyecto.
- Las rutas están tipadas (`typedRoutes`, más `noUncheckedIndexedAccess` en el tsconfig): `pnpm typecheck` falla con un `href` o un `redirect` a una ruta que no existe. Un componente que recibe un `href` es genérico con `Route<T>` (como `Breadcrumb` y `NavLink`), y una ruta guardada en una constante lleva `as const`; nunca `as Route`.
- Antes de usar una API de Next.js, lee su guía en `node_modules/next/dist/docs/`: esta versión cambia APIs y convenciones (`proxy.ts` en vez de `middleware.ts`, `refresh()`, TypeScript 7 con el CLI).
- Cada página y cada Server Action empieza con `requireUser()`. Valida con Zod en el servidor (`src/shared/forms.ts`). No uses la clave secreta en la app.
- Las lecturas de una pantalla van en el `data.ts` de su módulo (`core/<x>/data.ts` o `modules/<tipo>/…/data.ts`), no en la página (decidido por el usuario el 2026-12-05). Es la capa de acceso a datos que recomienda Next.
  - Una función por pantalla (`loadProducts`, `loadEvaluation`) recibe el cliente de `requireUser()` y devuelve los datos ya unidos. La página no llama a `.from()` ni a `must()`, ni une resultados con `Map`.
  - La página valida los parámetros, llama a esa función y pinta.
  - Las lecturas no van en `actions.ts`: ese archivo es solo para escrituras. Con `"use server"`, cada función que exporta es un endpoint público (POST).
  - La lógica pura (filtrar, ordenar, calcular) va en su propio archivo, con sus pruebas, como `core/products/list.ts`.
  - Las pantallas que aún leen dentro de la página pasan a `data.ts` cuando se toquen.
- Local: la app va en `http://localhost:3000`, no en `127.0.0.1`, porque las passkeys no aceptan una IP como RP ID. Tras cambiar el código: `pnpm typecheck`, `pnpm lint`, `pnpm knip`, `pnpm test` y `pnpm build`. knip (`knip.jsonc`) falla con un archivo, una exportación o una dependencia sin uso: bórralos, no los ignores. Si cambia una pantalla o una acción, también la e2e de esa área (Playwright, ver README) y, si no cubre el cambio, añádelo en su archivo de `e2e/`.
- La e2e cuesta: se ejecuta lo justo (decidido por el usuario el 2026-12-05).
  - Mientras se itera: `pnpm test` y solo el archivo de la e2e afectado (`pnpm test:e2e products`).
  - Una vez, antes de entregar: la e2e completa (`pnpm test:e2e`) y después los revisores. Los revisores van una vez por entrega, no por iteración.
  - Si falla, lee primero el error y su `error-context.md` en `test-results/` (texto con lo que había en la página). Abre una captura solo si el texto no basta.
  - La e2e sirve para comprobar que todo funciona como se espera, no para sacar imágenes. Para la captura de una pantalla que no cambió (para un revisor o para Stitch), no se ejecuta: se captura con `playwright-cli` contra `pnpm dev`, sin compilar (decidido por el usuario el 2026-12-08).
- Para mirar o manejar la app mientras se trabaja (una comprobación que no se repite), usa la skill `playwright-cli` (`npx playwright cli`, la que trae la versión fija de Playwright del proyecto), no un script suelto. Lee la instantánea, que es texto, y busca en ella con `find`; una captura solo para ver el aspecto. Está en prueba desde el 2026-12-05 (decidido por el usuario), con estas condiciones:
  - el perfil va en memoria y con Edge (`.playwright/cli.config.json`): nada de `--persistent`;
  - nunca contra producción ni con cuentas reales;
  - las salidas van a `.playwright-cli/` (ignorada en git, puede guardar credenciales).
- Si cambia una pantalla, ejecuta su archivo de la e2e con `E2E_SCREENSHOTS=<carpeta fuera del repo>` y abre las capturas de esa pantalla (escritorio y móvil, claro y oscuro) antes de entregar. La carpeta guarda la ejecución anterior, y `changed.txt` lista solo las capturas que cambiaron: las demás no hace falta abrirlas otra vez. Si la e2e no la captura, añade la captura (`shot`, en `e2e/fixtures.ts`). Sin mirar sus capturas, una pantalla no está revisada: la e2e comprueba textos y elementos, no cómo se ve.
- Antes de entregar cambios en el frontend, pasa el agente `nextjs-reviewer` y, si cambian pantallas, `ui-ux-reviewer` con la carpeta de capturas. Usan las skills de Vercel de `.claude/skills/` (origen y licencia en `NOTICE.md`).
- La usabilidad se audita aparte con `ux-auditor`, al cerrar una fase o un módulo o cuando se pida, no en cada entrega: recorre las tareas en la app local contra [docs/design/ux-rubric.md](docs/design/ux-rubric.md) (heurísticas de Nielsen, WCAG 2.2 AA y estados).

## Reglas de datos

- No inventes información experimental, precios ni valores nutricionales. Lo que no se sabe queda `null`.
- Distingue lo comprobado (`findings.evidence_level = 'confirmed'`), lo preliminar, las hipótesis (`hypotheses`) y lo planificado (`experiments.status = 'planned'`).
- Un precio nunca se edita ni se borra, ni siquiera con un script: uno mal tecleado se anula con su motivo (`voided_on`, `void_reason`) y se añade el bueno. La anulación es definitiva y el precio anulado sigue en el historial pero no cuenta en ningún coste (decidido por el usuario el 2026-12-08). La base lo impone. La única excepción es unir un proveedor mal escrito con el bueno (`merge_suppliers`): mueve sus precios al bueno, porque la observación es la misma y solo su nombre estaba repetido; un proveedor con precios no se borra, se une. Una receta con experimentos realizados no cambia su composición (productos y cantidades): se crea `version + 1` con `parent_id`. Sus notas sí se pueden editar.
- Una hipótesis con un experimento realizado o fallido que la pone a prueba no cambia su enunciado ni su razonamiento (su veredicto sí); se escribe antes del resultado y no se reescribe. Con cualquier experimento, tampoco se borra: sin ninguno, sí. La base lo impone (decidido por el usuario el 2026-12-08). Si hay que reformularla, se crea otra. Un experimento realizado tampoco cambia ni quita la hipótesis que puso a prueba (sí puede enlazar una que le faltaba).
- Un experimento realizado o fallido no vuelve a planificado ni a cancelado (confirmado por el usuario el 2026-11-27). Si se registró por error, se borra.
- Una evaluación de herramienta realizada no cambia de herramienta, revisión ni ámbito. Si el repo cambia, se evalúa otra vez y se compara con la anterior.
- En una comprobación, lo que dice la documentación de la herramienta es `claimed`, no `read`, hasta verlo en su código.
- Las cantidades de receta van en la unidad del producto (`g`, `ml` o `unit`). Un producto con precios o en recetas no cambia de tamaño ni de unidad: otra presentación es otro producto.
- Por ahora todos los precios son en DOP: las vistas suman sin separar monedas.
- Un proyecto no cambia de tipo ni de clave: la clave (`ALI-1`, `HER-1`) la asigna la base y se cita en commits y conversaciones. Solo se borra un proyecto vacío, y su clave no se reutiliza nunca (el número sale de un contador que solo sube); para uno que ya no se usa, se archiva (decidido por el usuario el 2026-12-08).

## Supabase: proyecto propio, mismo flujo que shots-bar

Antes de cambiar algo de Supabase, consulta la documentación oficial: https://supabase.com/docs.

- `supabase/migrations/` es la fuente de verdad. Cada cambio va en una migración nueva, solo hacia adelante. **Nunca** edites una migración ya aplicada.
- Sin destino, el CLI (v3) actúa sobre el stack local. Todo lo que toque el proyecto hosted lleva `--remote` explícito y al final del comando. Si el destino es ambiguo, para.
- En cada tabla nueva:
  - columna `owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade`;
  - RLS activado;
  - `revoke all ... from anon, authenticated` y después grants explícitos;
  - una política por operación con `(select auth.uid()) = owner_id`, `to authenticated`;
  - índices para `owner_id` y para cada FK.
  - Excepción: una tabla interna que la API no usa (como `project_key_counters`) lleva RLS activado sin políticas ni grants, y solo la escribe una función `security definer`; su índice de `owner_id` puede ser la clave primaria.
- Vistas: `with (security_invoker = true)`, `revoke all from anon, authenticated` y `grant select to authenticated`.
- Funciones: `security invoker` por defecto, con `set search_path = ''`. Si hace falta `security definer`: nombres calificados y `grant execute` explícito.
- Flujo:
  1. `pnpm run supabase:migration:new -- <nombre>`
  2. `pnpm supabase:db:reset:local`
  3. Tests de RLS, con casos permitidos y denegados, en `supabase/tests/`; ejecuta `pnpm supabase:test:local`
  4. `pnpm supabase:types`, luego `pnpm typecheck` y los tests
  5. Dejar los cambios sin commit y proponer el mensaje. El usuario los revisa y hace el commit.
  6. `pnpm supabase:db:push:dry-run`
  7. Aprobación explícita del usuario, con la migración ya confirmada en git
  8. `pnpm exec supabase db push --remote` (a propósito, no tiene alias). Sin terminal interactiva, el CLI exige `--yes`; úsalo solo después del paso 7.
  9. `pnpm supabase:migrations:list` y `pnpm supabase:types:remote`. El generador remoto es de otra versión: cambia el formato, añade `__InternalSupabase` y marca nullable todas las columnas de las vistas. Si las tablas coinciden, vuelve a los tipos locales con `git checkout -- src/shared/database/database.types.ts`.
- Prohibido salvo que el usuario lo pida: `db reset --remote`, `db push --include-seed`, `migration repair`.
- No hagas commit de `supabase/.temp/`, `supabase/.branches/`, `.env*`, claves ni volcados de datos reales.

## Anti-pausa (plan Free)

Hay dos piezas: la función `public.keepalive()`, ejecutable solo por `anon`, y el workflow `.github/workflows/supabase-keepalive.yml`, que la llama 3 veces al día. Necesita los secrets `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`, y que el repo sea **privado**: en repos públicos, GitHub desactiva los cron tras 60 días sin actividad.

## Avisos de herramientas

Lo que hacen las herramientas y no se espera: no son fallos del código del proyecto. Cuando algo falle por la herramienta, añade aquí qué pasa y cómo evitarlo.

### Supabase local (Docker en Windows)

- `pnpm supabase:start` no arranca lo que la app no usa: Realtime, imgproxy, Edge Functions ni los logs (logflare y vector). Storage sí, desde el 2026-12-06: las capturas de productos suben sus fotos a un bucket. Así ocupa unos 640 MiB (Storage, unos 100) en vez de unos 1,7 GB recién arrancado, y `db reset` respeta la exclusión. Studio no muestra logs. Si la app empieza a usar uno de esos servicios, quítalo del script.
- `-x` se repite por servicio (`-x realtime -x storage-api`). Separados por comas, el CLI los ignora sin avisar y arranca todo.
- `pnpm supabase:db:reset:local` podía terminar con `Error status 502` **después** de `Restarting containers...` (la salud de Storage o Kong al reiniciar, no la migración); mientras Storage estuvo excluido no volvió a salir, y con Storage de vuelta puede reaparecer. Si las migraciones aparecen como `Applying migration ...` sin error, la base está bien. Si la API sigue en 502: `pnpm supabase:stop`, luego `pnpm supabase:start`.
- El contenedor `vector` (logs) entraba en bucle de reinicios porque no alcanza el daemon de Docker; el script ya no lo arranca. Si un `supabase start` sin el script lo deja bloqueando por conflicto de nombre, elimina solo ese contenedor: `docker rm -f supabase_vector_research_lab`.
- El reset borra los datos importados y el usuario de prueba. Para conservarlos, antes del reset vuelca solo los datos con `supabase_admin`: `pg_dump --data-only --disable-triggers --schema=public` y, aparte, `--table=auth.users --table=auth.identities --table=auth.webauthn_credentials`, dentro del contenedor `supabase_db_research_lab`. Después del reset, cárgalos con `psql -U supabase_admin -v ON_ERROR_STOP=1 -1 -f`, primero `auth`, y compara las filas de cada tabla. Si no hay volcado, recrea el usuario con la API de administración local (ver README) y vuelve a importar con `research/chocolate/import.mjs`, las etiquetas y las correcciones de `research/chocolate/fixes/`.

### Supabase hosted (configuración de Auth)

- `supabase config push` envía **todo** lo que declara `config.toml`, y este tiene valores de local: `site_url` con localhost, frecuencia de emails, longitud del OTP, MFA y tamaño del pool. Nunca lo empujes tal cual. Usa un `config.toml` mínimo, con solo lo que quieres cambiar, en otra carpeta con `--workdir`, y revisa antes `supabase config diff`. Lo que el archivo no declara queda igual en hosted.
- El CLI no sincroniza las passkeys (`[auth.passkey]` ni `[auth.webauthn]`): van por la API de gestión (`PATCH /v1/projects/<ref>/config/auth` con `passkey_enabled` y `webauthn_rp_*`).
- Cambiar el RP ID de las passkeys invalida todas las registradas.

### Vercel CLI

- `vercel link` escribe un `VERCEL_OIDC_TOKEN` en `.env.local` y repite líneas en `.gitignore`. Copia `.env.local` antes, restáurala después y revisa el diff del `.gitignore`.
- `vercel env add` pide confirmación con los nombres que parecen secretos (`…KEY`), aunque no haya terminal. Usa `--type config --value <valor> --yes` para valores públicos (`NEXT_PUBLIC_*`) y `--type secret` para los privados.
- Las variables `NEXT_PUBLIC_*` se incrustan al compilar: tras cambiarlas, hace falta un despliegue nuevo.
- Crear un proyecto desde el CLI lo deja con el preset "Other". El framework se fija en `vercel.json`.
- Vercel despliega un preview por cada rama, también las de Dependabot. Los previews no tienen variables, así que su build falla en `src/shared/supabase/config.ts`. Por eso `vercel.json` solo despliega `main`, con `git.deploymentEnabled`. Usa `**` y no `*`: el patrón no cruza `/`, y las ramas de Dependabot llevan barras. Una rama creada antes de este cambio conserva el `vercel.json` anterior hasta que se actualice con `main`.

### Turnstile y navegadores automatizados

- En modo "Managed", Turnstile no entrega token a un navegador automatizado. `pnpm test:e2e` solo funciona en local, con las claves de prueba de Cloudflare. En producción, comprueba que el widget se pinte sin error de dominio; la entrada real la hace una persona.
- Playwright usa el Edge instalado (`channel: "msedge"` en `playwright.config.ts`), así que no hace falta `playwright install`. Con Puppeteer, `launch()` no arrancaba Edge en este Windows; con Playwright sí.

### Terminales en Windows

- Git Bash convierte en ruta de Windows cualquier argumento que empiece por `/`: `curl -w "/login"` imprime `C:/Program Files/Git/login`. Evita empezar así o usa `MSYS_NO_PATHCONV=1`.
- PowerShell 5.1 parte los argumentos con comillas de los programas nativos: un `git commit -m` de varias líneas falla. Escribe el mensaje en un archivo y usa `git commit -F <archivo>`.
- `pnpm test:e2e` compila y arranca su propia app en `http://localhost:3001`, y la para al terminar. El 3000 queda para `pnpm dev`, y `rp_origins` (`supabase/config.toml`) admite los dos. Si el 3001 está ocupado, la e2e falla al empezar. Mira quién escucha (`Get-NetTCPConnection -LocalPort 3001 -State Listen`): si es un resto de una ejecución del agente, para ese proceso (`Stop-Process` con su `OwningProcess`); si no, pregunta.
- Parar `pnpm start` matando solo el proceso de pnpm deja vivo `next start` en su puerto, y el siguiente falla con `EADDRINUSE`. Para el proceso que escucha en ese puerto, como arriba.
- Si el 3000 lo ocupa un `next dev` que no arrancó el agente, no lo pares. La e2e no lo usa.
- Con `core.autocrlf=true`, Git convierte a CRLF al hacer checkout. El SHA-256 de un archivo clonado no coincide con el publicado: calcúlalo sobre `git show HEAD:<ruta>`. En este repo no pasa: `.gitattributes` fuerza LF, que es lo que exige Biome.

### Linter de DESIGN.md (`@google/design.md`)

- En Windows, `pnpm dlx @google/design.md` falla con `%1 is not a valid Win32 application` y `npx` no imprime nada: el binario se llama `design.md` y Windows lo trata como un archivo Markdown. Usa el alias del mismo paquete: `pnpm --package=@google/design.md dlx designmd lint docs/design/DESIGN.md`.

### Biome

- ESLint no sirve aquí: `typescript-eslint` exige TypeScript <6.1 y TypeScript 7 no trae la API de JavaScript (`require("typescript").createSourceFile` no existe). Biome no depende de TypeScript.
- Biome también formatea: 80 columnas, 2 espacios, comillas dobles, punto y coma y comas finales, el estilo de Prettier. `pnpm format` formatea todo y `pnpm lint` (`biome check`) falla si algo no está formateado. El hook de Claude Code formatea lo que escriben los agentes. `assist` sigue desactivado: reordenaría los imports.
- Formatea también YAML. El Markdown no (decidido por el usuario el 2026-12-04): Biome rellena las tablas para alinearlas, y los documentos son casi todo tablas que se editan a menudo, así que cada cambio de una celda saldría en el diff como la tabla entera. `pnpm-lock.yaml` queda fuera porque lo genera pnpm.
- Los finales de línea son LF en todas partes (`.gitattributes`): con CRLF, `pnpm lint` falla en cada archivo que git reescriba.
- En Biome 2.6, `"recommended": true` está obsoleto; se usa `"preset": "recommended"`.
- Para un archivo suelto: `pnpm exec biome check <archivo>` (formato y lint) o `pnpm exec biome format --write <archivo>`.
- En VS Code, el formateador de este proyecto es Biome (extensión `biomejs.biome`). Hay que fijarlo también por lenguaje (`[typescript]`, `[typescriptreact]`, `[javascript]`, `[json]`, `[jsonc]`, `[css]`, `[yaml]`), porque una configuración de usuario por lenguaje con Prettier gana a la general del proyecto. `.vscode/` es local (está en `.gitignore`).

### PostgreSQL

- Una función que escribe, llamada en un `WHERE` (`where id = f()`), se ejecuta una vez por fila. En los tests, llámala una sola vez con `select set_config('test.x', f()::text, true)` y lee `current_setting('test.x')` (ver `supabase/tests/domain_rules.sql`).

### Next.js arrancado por un agente

- `next dev` lanzado por un agente crea o actualiza un `AGENTS.md` con un bloque en inglés (`nextjs-agent-rules`) que repite la regla de leer `node_modules/next/dist/docs/`. Está desactivado con `agentRules: false` en `next.config.ts`. Desde Next 16.5 escribe también un bloque de actualizaciones (`nextjs-agent-upgrade`) y, si hay una versión recomendada, para el `next build` del agente con un aviso: eso lo apaga `experimental.agentUpgrade: false`, porque las versiones llegan por Dependabot y los avisos de seguridad por `pnpm audit` en la CI. Las reglas de este proyecto viven en este `CLAUDE.md` (el nombre que lee Claude Code; Codex no se usa): si aparece un `AGENTS.md`, revisa esa opción y no lo confirmes.
