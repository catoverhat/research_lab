# Plan de mejora: proyecto de Herramientas y sus evaluaciones

Propuesta del 09/12/2026. El 10/12/2026 el usuario eligió el rumbo: ver [Rumbo decidido](#rumbo-decidido-10122026). Cada decisión que sigue abierta espera su respuesta antes de tocar código o datos.

Dos objetivos en uno:

1. Mejorar la página del proyecto de Herramientas y la del detalle de una evaluación, en escritorio y en móvil: qué muestra cada una y cómo se llega a cada dato.
2. Usar esas dos páginas para probar qué añaden o sugieren otras fuentes de reglas de UX frente a lo que ya hay, para el conjunto de reglas que el usuario quiere reunir (opción 3: probar y después evaluar en HER-1).

## Páginas de prueba

| Página | Producción | Local |
|---|---|---|
| Proyecto de Herramientas | `/projects/5651a82d-0fbf-449f-8961-95f35a4c325a` (HER-1, ver D1) | `/projects/08793e9b-a48c-4e37-af32-ef487f601801` (HER-1, «Validación de herramientas») |
| Detalle de una evaluación | `/projects/<id>/evaluations/<evaluationId>` | Dos casos: la última de Impeccable (compara con una anterior) y una evaluación sencilla |

- **Datos de prueba**, para los casos que HER-1 no tiene: la cuenta local `mock@research-lab.test` (contraseña `local-dev-password`), con herramientas inventadas y aparte de los datos reales. Se carga, o se vuelve a cargar desde cero, con `node research/mock/load.mjs`, también tras un `db reset`. Los id cambian en cada carga: se busca el proyecto por su clave.
  - HER-1 «Elegir dependencias (prueba)»: 34 evaluaciones de 21 herramientas. Incluye una herramienta con 6 evaluaciones en tres ámbitos, reevaluaciones con su evaluación anterior, herramientas con solo planificadas o solo canceladas, una en uso cuya última evaluación la rechaza, una adopción quitada, una evaluación sin comprobaciones, 11 hallazgos, todos enlazados a su evaluación, y ninguna hipótesis. Las 12 adopciones salen de una evaluación de su misma herramienta.
  - HER-2 «Herramientas de diseño (prueba)»: 6 evaluaciones; 2 de sus herramientas también están en HER-1 (para D3).
  - HER-3 «Proyecto vacío (prueba)»: sin evaluaciones (para el estado vacío).
- En escritorio (1280 px) y en móvil (390 px).
- Todo en local: CLAUDE.md prohíbe automatizar contra producción.
- Capturas con `playwright-cli` contra `pnpm dev`, sin la e2e.

## Estado actual (comprobado en local el 09/12/2026)

- **La página del proyecto** muestra, en este orden:
  1. La ficha del proyecto.
  2. «Hipótesis y hallazgos» (`EvidenceSection`, común a todos los tipos de proyecto).
  3. «Evaluaciones» ([evaluations-section.tsx](../../src/modules/tools/evaluations-section.tsx)): desde `90760b1`, una fila por herramienta con su evaluación vigente y las anteriores plegadas en la fila. La vigente es la realizada más reciente; si no hay, la planificada, y después la cancelada ([current.ts](../../src/modules/tools/current.ts)). Muestra ámbito, recomendación, decisión, comprobaciones y cobertura. No tiene búsqueda ni filtros.
  4. «Inventario» ([inventory-section.tsx](../../src/modules/tools/inventory-section.tsx)): lo adoptado en todos los repositorios. No depende del proyecto.
- **Datos de HER-1 en local:**
  - 34 evaluaciones de 32 herramientas. Solo Impeccable tiene varias (3); producción puede tener más.
  - 0 hipótesis.
  - 7 hallazgos: 3 enlazados a su evaluación (`findings.tool_evaluation_id`) y 4 sueltos en el proyecto.
  - 17 adopciones en uso. 6 son de herramientas sin ninguna evaluación, y hoy solo se ven en «Inventario»: vercel-labs/agent-skills, unclebob/ub-mode (en dos ámbitos), security-review, biomejs/biome y dependabot (comprobado el 10/12/2026).
  - 13 de las 17 adopciones no tienen evaluación enlazada (`evaluation_id` vacío): 7 son de herramientas que sí tienen una, y 6 de las de arriba. Ninguna enlaza la evaluación de otra herramienta (comprobado el 10/12/2026).
- **No hay página por herramienta.** Cada evaluación tiene la suya, y ese detalle ya muestra sus hallazgos.
- **Se mantiene la regla de datos de CLAUDE.md:** una evaluación realizada no cambia de herramienta, revisión ni ámbito; si la herramienta cambia, se evalúa otra vez. Lo que cambia es cómo se presentan las evaluaciones, no que pueda haber varias.

## Rumbo decidido (10/12/2026)

El usuario eligió el **catálogo**: HER-1 reúne todas las herramientas evaluadas, y su página responde a dos preguntas: qué espera una decisión suya y dónde está la herramienta X. Con una lista que puede ser muy larga, «Hipótesis y hallazgos» e «Inventario» no aportan. La otra opción, un proyecto por necesidad («Formatter y lint») con sus candidatas comparadas criterio a criterio, no se eligió.

Entran tres cambios:

1. **Primero, lo que espera al usuario.** Encima de la lista, chips con su número que filtran la lista (`FilterChips`, como en Productos). Así una lista larga deja de pesar: se entra por un chip, no bajando.

   | Chip | Qué cuenta | De dónde sale |
   |---|---|---|
   | Todas | Todas las herramientas del proyecto | — |
   | Sin decidir | La evaluación vigente está realizada y no tiene decisión | Ya existe: la insignia «Sin decidir» de la fila |
   | Planificadas | La evaluación vigente está planificada | `status = 'planned'` |
   | En uso pero rechazada | En uso, y la evaluación vigente dice «No adoptar»: la decisión del usuario o, si aún no decidió, la recomendación del agente (D9) | `tool_adoptions` sin `removed_on` |
   | En uso | Con una adopción vigente | El inventario (punto 3) |

   No hay chip «Por reevaluar» (D8). En su lugar, la fila lleva una insignia cuando hay una versión más nueva que la evaluada (punto 2).

2. **Una fila por herramienta, con búsqueda y orden.** La fila por herramienta ya existe (`90760b1`). Falta lo de Productos:
   - la búsqueda por nombre (`SearchField`);
   - los chips del punto 1;
   - «Ordenar» (`FilterSelect`), en un `FilterForm` con `PendingScope`. Por defecto, por el número de comprobaciones a favor de la evaluación vigente, de más a menos (D5);
   - los filtros en la URL (`?q=`, `?filtro=`, `?orden=`), para compartirlos y volver atrás.

   La fila lleva la insignia «Nueva versión» cuando existe una versión más nueva que la evaluada: es el aviso de que toca reevaluarla. Al reevaluar con esa versión, la insignia desaparece. La versión nueva sale de la última versión conocida de cada herramienta, que anota el agente cuando va a hacer una evaluación (D8 y D12).

   Mientras no haya página de herramienta, la fila enlaza a su evaluación vigente, cuyo detalle ya compara con la anterior.

3. **El inventario pasa a la fila.** Se quita la sección «Inventario».
   - Bajo el nombre, como hoy la revisión y la fecha, cada fila dice dónde se usa la herramienta: «En uso: research_lab 4.13.3 · Global».
   - En la lista queda el chip «En uso».
   - Cada adopción sale en la fila de su herramienta (por `tool_id`) en cada proyecto donde se evaluó.
   - Toda adopción tiene su evaluación (D10): las herramientas en uso sin ninguna reciben una evaluación planificada en HER-1, y la base lo exige desde entonces.

Además, en un proyecto de Herramientas no se muestra «Hipótesis y hallazgos» (P2). Los hallazgos siguen en el detalle de su evaluación: cada hallazgo de un proyecto de Herramientas se enlaza a su evaluación, y la base lo exige (D2).

**Las reglas de la base** (D2 y D10), cada una con su test pgTAP escrito antes y visto fallar:
- Una adopción tiene evaluación: `tool_adoptions.evaluation_id` pasa a `not null`.
- La evaluación de una adopción es de la misma herramienta (trigger, D10).
- La herramienta guarda su última versión conocida y la fecha en que se consultó (dos columnas nuevas en `tools`, D8).
- Un proyecto de Herramientas no tiene hipótesis (trigger, D11).
- En un proyecto de Herramientas, un hallazgo tiene su evaluación: `findings.tool_evaluation_id` obligatorio cuando el proyecto es de tipo `tools` (trigger, porque depende de otra tabla).

Las migraciones van después de corregir los datos, en local y en el proyecto alojado (con la aprobación del usuario): si no, fallan al aplicarse. También hay que adaptar la carga de prueba (`research/mock/load.mjs`): su HER-1 tiene 3 hallazgos sueltos y 2 hipótesis.

**Quedan para después**, cuando se haya usado el catálogo un tiempo:
- La página de cada herramienta (la segunda parte de P3, con la ruta de D3).
- Los criterios de adopción en el proyecto. Las reglas del usuario («licencia MIT o Apache», «sin telemetría») irían en la página del proyecto, con cuántas herramientas quedan sin comprobar en cada criterio. Es lo que en un proyecto de Herramientas haría el papel de las hipótesis.

**Cómo se construye**, según CLAUDE.md:
- La lectura sale de `EvaluationsSection` a `modules/tools/data.ts`, que aún no existe: hoy la sección lee dentro.
- El filtrado, los recuentos de los chips y el orden van en una función pura con sus pruebas (`modules/tools/list.ts`), como `core/products/list.ts`.
- Se reutilizan `SearchField`, `FilterChips`, `FilterSelect`, `PendingScope` y `PendingList`.
- `e2e/tools.spec.ts` cubre los chips, la búsqueda y la línea «En uso», con capturas de escritorio, móvil y oscuro.

## Problemas que señaló el usuario (09/12/2026) y propuesta

Estado tras el 10/12/2026:
- P1: decidido, el catálogo.
- P2: decidido, con la regla en la base (D2).
- P3: la lista está hecha (`90760b1`); la página de la herramienta, aplazada.
- P4: decidido (D4).
- P5: decidido (D5).

### P1. La página se organiza por lo que muestra y por cómo se llega a cada dato

Propuesta: la página del proyecto pasa a ser el catálogo de herramientas evaluadas, para buscar, filtrar y entrar en una herramienta. Todo lo de una herramienta se reúne en su propia página (P3).

### P2. Hipótesis y hallazgos no tienen sentido en el proyecto: la conclusión es de cada herramienta

Propuesta:
- En un proyecto de Herramientas no se muestra «Hipótesis y hallazgos».
- Cada hallazgo va con su evaluación (el enlace ya existe) y se ve en la página de su herramienta y en el detalle de la evaluación.

Decide el usuario (D2):
- Qué hacer con los 4 hallazgos sueltos de HER-1: enlazar cada uno a su evaluación con un script de correcciones, o quitar los que sean hechos y no conclusiones.
- Si la base debe exigir que, en un proyecto de Herramientas, cada hallazgo tenga su evaluación (trigger con su test pgTAP), para que no vuelva a pasar.

### P3. La lista no puede crecer sin control: una fila por herramienta y su historial en su página

Propuesta:
- **La lista** tiene una fila por herramienta, con su evaluación vigente: estado, recomendación, decisión, ámbito y fecha, más el número de evaluaciones («3 evaluaciones»).
- **Una página por herramienta** reúne:
  - su ficha;
  - sus evaluaciones, de la más reciente a la más antigua, con la comparación entre ellas;
  - sus hallazgos;
  - dónde se usa (P4).
- Cada evaluación conserva su página de detalle.

Decide el usuario (D3):
- La ruta: dentro del proyecto (`/projects/<id>/tools/<toolId>`) o global (`/tools/<toolId>`), porque una herramienta puede evaluarse en más de un proyecto.
- Qué evaluación es la vigente. Se propone la más reciente realizada y, si solo hay planificadas, la planificada.

### P4. «Inventario» sobra

Propuesta: se quita la sección. Lo que mostraba (dónde se usa cada herramienta, en qué versión y desde cuándo) pasa a la página de la herramienta, por ejemplo «En uso en research_lab desde 06/12/2026, versión 4.13.3». En la lista queda un filtro «En uso».

Decide el usuario (D4): si ese dato se muestra en la herramienta o deja de mostrarse.

### P5. Filtros y una forma fácil de encontrar lo que se busca

Propuesta: reutilizar lo de Productos.
- Búsqueda por nombre (`SearchField`).
- Filtros plegados en «Filtros (n)» en el móvil (`FilterForm`, `FilterSelect`, `PendingScope`): tipo, estado, recomendación o decisión, ámbito y «En uso».
- Orden: más reciente, por nombre, o sin decidir primero.

Decide el usuario (D5): qué filtros y qué orden por defecto.

## Prueba de plataformas

**Línea base:** `ui-ux-reviewer` tal como está (su lista de comprobación, los estados de [ux-rubric.md](ux-rubric.md) y las guías de Vercel).

**Candidatas:** las referencias de Impeccable en el commit `d94baf8` (Apache-2.0). El 07/12 HER-1 leyó 5 de sus 45 archivos (`critique`, `critique-rubric`, `harden`, `audit` y `operate`) y adoptó dos en ux-rubric.md. De los 40 restantes encajan 8:

| Archivo | Qué cubre | Para qué aquí | Prioridad |
|---|---|---|---|
| `shape.md` | Descubrir qué hay que hacer y cómo debe funcionar, y cerrar un brief sin código | P1 | Alta |
| `adapt.md` | Adaptar entre escritorio y móvil; divulgación progresiva («secondary content in tabs/accordions») | P5 y las tarjetas del móvil | Alta |
| `distill.md` | Lo esencial frente a lo que se oculta hasta que hace falta; una sola acción principal; exceso de información | P2, P4 y la lista larga | Alta |
| `layout.md` | Convertir la prioridad en orden de lectura, agrupación y densidad, con pautas para pantallas de trabajo («Operate») y de lectura («Read») | P1 | Alta |
| `clarify.md` | Textos de la interfaz: qué pasó, qué importa y qué hacer | «Comprobaciones», «Cobertura» y las ayudas | Media |
| `typeset.md` | Jerarquía y lectura rápida en pantallas de trabajo y de lectura | La lista densa y el informe de una evaluación | Media |
| `polish.md` | Repaso final dentro del sistema visual (lee el DESIGN.md) | Después de los cambios | Media |
| `onboard.md` | El primer valor y los estados vacíos | Un proyecto sin evaluaciones | Baja |

**Quedan fuera, y por qué:**
- **Crean identidad visual:** `bolder`, `quieter`, `colorize`, `delight`, `overdrive`, `craft`, `craft-floor`, `generate`, `new-work*`, `visualize` y `mode-*`. El sistema visual ya está en DESIGN.md.
- **Apps nativas:** `ios`, `android` y `*.native`.
- **Herramientas internas de Impeccable:** `live*`, `hooks`, `init`, `doctor`, `routing`, `region-map`, `component-review`, `document` y `extract`.
- **Otra pregunta:** rendimiento (`optimize`), movimiento (`animate`) y la higiene del proyecto (`foundations`: secretos, página 404, iconos, CI y cabeceras, comprobados con su CLI). `foundations` faltaba en la primera versión de este plan.
- **[taste-skill](https://github.com/Leonxlnx/taste-skill):** no encaja. Es dirección de arte para webs de negocio y de marketing (planes de página por tipo de negocio, secciones, fotos, fondos, efectos y textos), no UX de una app de datos.

**Opcional, Stitch (D7):** pedirle con el mismo brief una propuesta de escritorio y de móvil para la página del proyecto, siguiendo [stitch.md](stitch.md). Ya tiene en el lienzo «Proyecto: Elegir dependencias para mis proyectos» y «Evaluación de herramienta».

**Cómo se prueba:**

1. Capturas de las dos páginas antes de cambiar nada, en escritorio y en móvil.
2. Línea base: `ui-ux-reviewer` sobre las dos páginas, sin pistas.
3. La misma revisión con las referencias de prioridad alta como lista de comprobación y, aparte, con las de prioridad media. Las referencias se descargan del commit `d94baf8` y se leen como criterios: de Impeccable no se instala ni se ejecuta nada.
4. Una tabla comparativa con:
   - cada hallazgo;
   - quién lo encontró (la base, Impeccable alta, Impeccable media, Stitch);
   - si el usuario lo acepta;
   - el coste de cada pasada (tokens y tiempo).
5. Con la tabla, el usuario decide qué archivos entran en su conjunto de reglas, y se registra como evaluación en HER-1 (`research/tools/`), como la del 07/12.

## Orden

1. ✅ La prueba de plataformas (09/12/2026, [tools-ux-test-results.md](tools-ux-test-results.md)), con su evaluación en HER-1.
2. ✅ El rumbo (10/12/2026): el catálogo, con los cambios 1 a 3.
3. ✅ D2, D5, D8, D9, D10 y D11 (10/12/2026). No queda nada abierto para construir.
4. ✅ (10/12/2026: `research/tools/2026-12-10_catalog-data.sql`, en local y en el alojado) Primero los datos, con un script de correcciones en `research/tools/`, en local y, con la aprobación del usuario, en el proyecto alojado:
   - una evaluación planificada en HER-1 por cada herramienta en uso sin ninguna, y en ub-mode una por ámbito (D10), más una de Next.js (D2);
   - comprobar que ningún proyecto de Herramientas tiene hipótesis, también en el alojado (D11);
   - cada adopción enlazada a su evaluación (D10);
   - cada hallazgo suelto enlazado a su evaluación, salvo el del SC 2.5.3, que pasa a enunciado de la pregunta 12 de CON-1 (D2);
   - la carga de prueba (`research/mock/load.mjs`) adaptada a las reglas.
5. ✅ (10/12/2026: migración `tools_catalog_rules`, en local y en el alojado) Las reglas de la base: tests pgTAP primero, luego la migración (ver «Las reglas de la base»).
6. Después las pantallas:
   - ✅ los chips, la búsqueda y el orden por comprobaciones a favor;
   - ✅ la línea «En uso» y la insignia «Nueva versión» en la fila;
   - ~~el script que consulta la última versión de cada herramienta en GitHub~~ y ~~el botón «Comprobar versiones»~~: retirados (D12). Lo hace el agente al preparar cada evaluación.
   - ✅ quitar «Inventario» e «Hipótesis y hallazgos» en los proyectos de Herramientas, y dejar de nombrar las hipótesis en el aviso de que el proyecto tiene datos.
7. ✅ (10/12/2026, salvo el botón) Capturas después de los cambios, y revisión del usuario en `pnpm dev`. Después, la e2e y los revisores.

## Decisiones

| | Decisión |
|---|---|
| D1 | Resuelto (09/12/2026): el proyecto de producción `5651a82d-…` es HER-1, de tipo Herramientas (comprobado en la base alojada). |
| D2 | Decidido (10/12/2026): los hallazgos sueltos se enlazan a su evaluación, y la base exige la evaluación en los proyectos de Herramientas. Por hallazgo, también decidido el 10/12/2026 (en HER-1 no había evaluación de esas herramientas, comprobado en local):<br>• Dependabot y pnpm 12: a la evaluación planificada de Dependabot (D10).<br>• ESLint no analiza TypeScript 7: a la evaluación planificada de Biome (D10), que lo sustituyó.<br>• create-next-app 16.5.0 y `cacheComponents`: a una evaluación nueva de Next.js en HER-1, planificada porque aún no tiene comprobaciones.<br>• No hay una skill dedicada al SC 2.5.3 (Label in Name): pasa a Conocimiento, como enunciado de la pregunta 12 de CON-1 «UX de apps web» («¿Contra qué estándares se revisa la UX de la app, y con qué agentes?»), y sale de HER-1. |
| D3 | Qué evaluación es la vigente: resuelto en `90760b1` (ver «Estado actual»). La ruta de la página de una herramienta (dentro del proyecto o global): aplazada con esa página. |
| D4 | Decidido (10/12/2026): el dato del inventario pasa a la fila, con la línea «En uso», y al chip «En uso» (punto 3). |
| D5 | Decidido (10/12/2026): la búsqueda por nombre, los chips del punto 1 y, por defecto, el orden por el número de comprobaciones a favor de la evaluación vigente, de más a menos. Las planificadas, sin comprobaciones, quedan al final. |
| D8 | Decidido (10/12/2026): no hay chip «Por reevaluar». La fila lleva una insignia cuando existe una versión más nueva que la evaluada, el caso en que toca reevaluar. De dónde sale, decidido (10/12/2026), opción A: la herramienta guarda su última versión conocida y la fecha de la consulta, que rellena un script que consulta npm o GitHub cuando el usuario lo pide. Vale para todas, estén en uso o no. Para poder compararlas, el script guarda la misma clase de referencia que usan las evaluaciones de esa herramienta: la versión de un paquete, o el commit de un repositorio sin versiones. Se descartó la opción B (comparar con la versión en uso de `tool_adoptions`): dependía de actualizar las adopciones a mano y solo valía para las que están en uso. |
| D9 | Decidido (10/12/2026): cuenta la decisión del usuario y, si aún no decidió, la recomendación del agente. |
| D12 | Decidido (10/12/2026): la consulta de D8 no puede depender de recordar un script, y un botón en la app es más complejo de lo que hace falta. Ni script ni botón: cuando el agente va a hacer una evaluación de una herramienta, compara su versión actual con la guardada (la revisión de su evaluación vigente) y anota la que encontró en `tools.latest_version` y `latest_checked_on`, que alimentan la insignia «Nueva versión». `research/tools/latest-versions.mjs` se retiró; su única ejecución fue en local (datos de prueba). |
| D10 | Decidido (10/12/2026): cada herramienta en uso sin ninguna evaluación (6 en local) recibe una evaluación planificada en HER-1, y la base exige que toda adopción tenga su evaluación, de la misma herramienta. unclebob/ub-mode, en uso en dos ámbitos, recibe una evaluación planificada por ámbito. |
| D11 | Decidido (10/12/2026): un proyecto de Herramientas no tiene hipótesis, y la base lo impide. Hoy hay 0 en el HER-1 real (en local) y 2 en el de prueba. |
| D6 | Decidido (09/12/2026): las de prioridad alta y las de media, en dos pasadas aparte; `onboard` queda fuera. |
| D7 | Decidido (09/12/2026): Stitch no entra en esta prueba; se usa al elegir el rediseño (P1 a P5). |
