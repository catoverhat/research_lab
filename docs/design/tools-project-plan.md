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
  - HER-1 «Elegir dependencias (prueba)»: 33 evaluaciones de 21 herramientas. Incluye una herramienta con 5 evaluaciones en dos ámbitos, reevaluaciones con su evaluación anterior, herramientas con solo planificadas o solo canceladas, una en uso cuya última evaluación la rechaza, una adopción quitada, una evaluación sin comprobaciones, 7 hallazgos enlazados, 3 sueltos y 2 hipótesis.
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
   | Por reevaluar | Por definir (D8) | — |
   | En uso pero rechazada | En uso, y la evaluación vigente dice «No adoptar» (D9) | `tool_adoptions` sin `removed_on` |
   | En uso | Con una adopción vigente | El inventario (punto 3) |

2. **Una fila por herramienta, con búsqueda y orden.** La fila por herramienta ya existe (`90760b1`). Falta lo de Productos:
   - la búsqueda por nombre (`SearchField`);
   - los chips del punto 1;
   - «Ordenar» (`FilterSelect`), en un `FilterForm` con `PendingScope`;
   - los filtros en la URL (`?q=`, `?filtro=`, `?orden=`), para compartirlos y volver atrás.

   Mientras no haya página de herramienta, la fila enlaza a su evaluación vigente, cuyo detalle ya compara con la anterior.

3. **El inventario pasa a la fila.** Se quita la sección «Inventario».
   - Bajo el nombre, como hoy la revisión y la fecha, cada fila dice dónde se usa la herramienta: «En uso: research_lab 4.13.3 · Global».
   - En la lista queda el chip «En uso».
   - Cada adopción sale en la fila de su herramienta (por `tool_id`) en cada proyecto donde se evaluó. Las de herramientas sin ninguna evaluación no tendrían fila: ver D10, que va antes de quitar la sección.

Además, en un proyecto de Herramientas no se muestra «Hipótesis y hallazgos» (P2). Los hallazgos siguen en el detalle de su evaluación. Antes de quitarla hay que resolver D2: si no, los hallazgos sueltos de HER-1 dejan de verse.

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
- P2: decidido; pendiente de D2.
- P3: la lista está hecha (`90760b1`); la página de la herramienta, aplazada.
- P4: decidido (D4).
- P5: en parte (D5).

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
3. Decidir D2, D5, D8, D9 y D10.
4. Primero los datos, con su script de correcciones y, si se decide, la regla de la base con su test pgTAP:
   - los hallazgos sueltos (D2);
   - las herramientas en uso sin evaluación (D10).
5. Después las pantallas:
   - los chips, la búsqueda y el orden;
   - la línea «En uso» en la fila;
   - quitar «Inventario» e «Hipótesis y hallazgos» en los proyectos de Herramientas.
6. Capturas después de los cambios, y revisión del usuario en `pnpm dev`. Después, la e2e y los revisores.

## Decisiones abiertas

| | Decisión |
|---|---|
| D1 | Resuelto (09/12/2026): el proyecto de producción `5651a82d-…` es HER-1, de tipo Herramientas (comprobado en la base alojada). |
| D2 | Los 4 hallazgos sueltos (en local): ¿se enlazan a su evaluación o se quitan? ¿Regla en la base? Va antes de quitar «Hipótesis y hallazgos». |
| D3 | Qué evaluación es la vigente: resuelto en `90760b1` (ver «Estado actual»). La ruta de la página de una herramienta (dentro del proyecto o global): aplazada con esa página. |
| D4 | Decidido (10/12/2026): el dato del inventario pasa a la fila, con la línea «En uso», y al chip «En uso» (punto 3). |
| D5 | En parte (10/12/2026): la búsqueda por nombre y los chips del punto 1. Falta: qué órdenes y cuál por defecto (hoy, las realizadas primero y la más reciente arriba), y los nombres finales de los chips. |
| D8 | «Por reevaluar»: ¿cuándo cuenta una herramienta? Por la antigüedad de su evaluación vigente (¿cuántos meses?), porque la versión en uso no es la evaluada (`tool_adoptions.version` frente a `revision`, que no siempre tienen el mismo formato), o las dos. Sin decidirlo, el chip no se construye. |
| D9 | «En uso pero rechazada»: ¿cuenta solo la decisión del usuario, o también la recomendación cuando aún no hay decisión? |
| D10 | Las herramientas en uso sin ninguna evaluación (6 en local) no tendrían fila al quitar «Inventario». ¿Se les crea una evaluación planificada en HER-1 para que entren en el catálogo, o se aceptan fuera? ¿La base debe exigir la evaluación (`tool_adoptions.evaluation_id` hoy admite null)? Va antes de quitar la sección. |
| D6 | Decidido (09/12/2026): las de prioridad alta y las de media, en dos pasadas aparte; `onboard` queda fuera. |
| D7 | Decidido (09/12/2026): Stitch no entra en esta prueba; se usa al elegir el rediseño (P1 a P5). |
