# UX: estándares, agentes y auditoría

Estado: **en revisión** (07/12/2026). Marca cada decisión con ✅ o cámbiala. Nada de esto está construido.

## Por qué

La app no dice lo que está haciendo: al pulsar un enlace no cambia nada hasta que llega la página, y crear o borrar algo termina sin confirmación. Ningún revisor lo señaló. La causa no es un fallo puntual: hoy se valida **lo que existe** contra reglas, pero nadie busca **lo que falta** contra un estándar de usabilidad. Lo que nunca se construyó no aparece en ningún diff, y los revisores revisan diffs.

Este documento hace tres cosas: valida qué agentes hacen falta, fija los estándares contra los que se revisa y deja una primera auditoría con su implementación estándar.

## Qué revisa hoy cada pieza

| Pieza | Estándar que aplica | Cómo mira | Lo que no puede ver |
|---|---|---|---|
| `ui-ux-reviewer` (agente, Sonnet) | Checklist propio, WCAG 2.2 AA y las Web Interface Guidelines de Vercel | Lee el código del diff y las capturas de la e2e | Las capturas son la pantalla ya cargada. De los estados solo pide «estados de carga sin saltos de diseño». No recorre tareas ni usa un marco de usabilidad |
| Skill `web-design-guidelines` (Vercel, commit `434b7f9`) | Unas 100 reglas de implementación | Estática, archivo por archivo | Ya pedía «spinner during request» y «warn before navigation with unsaved changes», y no salieron: se aplica al diff, y lo que falta no está en él |
| `nextjs-reviewer` | Calidad, seguridad y rendimiento de Next y React | Estática | No es de UX |
| axe-core en la e2e | Las reglas automatizables de WCAG 2.2 AA | El DOM de cada captura (claro, oscuro y móvil) | Lo que no se automatiza: el orden del foco, cómo suena, qué pasa entre el clic y la respuesta |
| Detector de Impeccable 4.13.3 en la e2e | 62 reglas deterministas de diseño y accesibilidad | El DOM de cada captura | Igual que axe: una pantalla quieta |
| [DESIGN.md](DESIGN.md) | Sistema visual, accesibilidad (WCAG 2.2 AA), movimiento y tono | Es la referencia de todos | No dice nada de carga, éxito, error del servidor, «no encontrado» ni conexión |

**Conclusión:** todas las piezas miran una pantalla quieta o un archivo. Ninguna (1) recorre una tarea de principio a fin, (2) mira lo que pasa entre la acción y la respuesta, (3) aplica un marco de usabilidad ni (4) busca lo que falta.

## Estándares de referencia

| Estándar | Qué responde | Cómo se usa aquí |
|---|---|---|
| [Las 10 heurísticas de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/) (NN/g) | ¿Se puede usar? Es el marco de la evaluación heurística | Revisar cada pantalla y cada tarea contra las 10, y dar a cada problema su gravedad de 0 a 4 ([escala de NN/g](https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/)); la nota de 0 a 4 por heurística es de la rúbrica de Impeccable, no de NN/g. Las que más pesan aquí: H1 *visibilidad del estado del sistema*, H3 *control y libertad*, H5 *prevención de errores* y H9 *reconocer, diagnosticar y recuperarse de errores* |
| [Límites de tiempo de respuesta](https://www.nngroup.com/articles/response-times-3-important-limits/) (Nielsen) | Qué respuesta toca según la espera | Hasta 0,1 s se siente instantáneo; hasta 1 s no se corta el hilo del pensamiento; hasta 10 s se mantiene la atención. De ahí lo que toca aquí: más de 1 s, una señal de que algo carga; más de 10 s, el progreso |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/), nivel AA (ya es el objetivo de DESIGN.md) | Accesibilidad | Criterios de los estados: SC 4.1.3 *Status Messages*, SC 3.3.1 *Error Identification*, SC 3.3.3 *Error Suggestion*, SC 3.3.4 *Error Prevention (Legal, Financial, Data)*, SC 2.2.1 *Timing Adjustable* (avisos que se cierran solos), SC 2.4.3 *Focus Order* y SC 2.4.11 *Focus Not Obscured (Minimum)* |
| [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/) | Cómo se construye cada patrón | El diálogo de confirmación (`alertdialog`) y los roles `status` y `alert` |
| [GOV.UK Design System](https://design-system.service.gov.uk/) | Patrones probados con personas reales | El [resumen de errores](https://design-system.service.gov.uk/components/error-summary/), el [aviso de éxito](https://design-system.service.gov.uk/components/notification-banner/) y la [página de confirmación](https://design-system.service.gov.uk/patterns/confirmation-pages/) |
| [Core Web Vitals](https://web.dev/articles/vitals) | Rapidez percibida, medible | LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1, en el percentil 75 |
| Guías de Next.js 16.5 (`node_modules/next/dist/docs/`) | Cómo se implementa en este stack | `loading.js`, `error.js`, `not-found.js`, `useLinkStatus` y `useOffline` (experimental) |
| Web Interface Guidelines de Vercel (ya fijadas) | Reglas de implementación | Siguen como checklist de `ui-ux-reviewer` |

## Agentes: validación y propuesta

| Opción | Qué aporta | Coste | En contra |
|---|---|---|---|
| **A. Ampliar `ui-ux-reviewer`** con la matriz de estados (abajo) y la pregunta «¿qué falta?» | Cierra el hueco en cada entrega | Bajo: unas líneas en el agente | Sigue mirando solo el diff |
| **B. Agente nuevo `ux-auditor`** | Evaluación heurística: las 10 de Nielsen puntuadas de 0 a 4 y las tareas principales recorridas con `playwright-cli` y la red lenta, para ver los estados. Cada hallazgo, con el estándar que incumple y su implementación estándar | Medio: un agente y su rúbrica. Se ejecuta al cerrar una fase o un módulo, no en cada entrega | Una evaluación heurística no sustituye a observar a la persona usando la app |
| **C. Impeccable completo** ([pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8/skill/reference), Apache-2.0, commit `d94baf8` del 07/12/2026) | Lo más completo encontrado. `critique`: Nielsen de 0 a 4, dos subagentes aislados (revisión y detector), personas y gravedad P0–P3. `audit`: accesibilidad, rendimiento, temas y responsive. `harden`: estados vacíos, de carga, de error y casos límite | Bajo para instalar; alto para encajarlo | Instalado, guarda cada informe y solo lo sube a su servicio con sesión iniciada en Impeccable Pro, fuera de la CI y sin `DO_NOT_TRACK` (`crates/account/src/critiques.rs:245-266`). Propone su propia dirección de diseño, que choca con DESIGN.md y Stitch. Son 45 archivos de referencia en inglés |
| **D. Skills de la comunidad** (Owl-Listener, wondelai, dembrandt y mastepanoski) | Lo mismo que B, ya escrito | Bajo | Evaluadas el 07/12/2026: ninguna mejora la rúbrica de Impeccable (ver «Resultado de las evaluaciones») |

**Recomendación: A + B, con la rúbrica de B copiada de Impeccable** (`critique-rubric.md` y `harden.md`, Apache-2.0, con la atribución en `.claude/skills/NOTICE.md`, como las skills de Vercel), sin instalar el paquete. Es el mismo camino que ub-mode: se copian los principios, no la herramienta. Impeccable pasó la evaluación de los 8 criterios el 07/12/2026 (ver «Resultado de las evaluaciones»).

### Decisiones

El usuario eligió A + B el 07/12/2026: primero se evalúa Impeccable y después las skills de Nielsen de la comunidad.

1. ✅ Ampliar `ui-ux-reviewer` con la matriz de estados.
2. ✅ Crear `ux-auditor` (solo lee y reporta, como los otros revisores; con el modelo de la sesión, porque juzga más de lo que comprueba).
3. ✅ La rúbrica de `ux-auditor`, copiada de Impeccable y adaptada: [ux-rubric.md](ux-rubric.md) (el usuario, 07/12/2026: implementar los resultados obtenidos). Si le faltan puntos de evaluación, se decide tras el primer informe de `ux-auditor`.
4. ☐ Una sección «Estados y respuesta» en DESIGN.md con el aspecto de cada estado. Qué debe ver la persona en cada uno ya está en la sección «Estados» de [ux-rubric.md](ux-rubric.md), que leen los dos agentes; DESIGN.md añadiría el aspecto cuando se decida la 6.
5. ☐ La e2e captura los estados transitorios: retrasa con `page.route` las peticiones de navegación (RSC) para fotografiar el esqueleto, y comprueba que cada acción deja su aviso (`role="status"`).
6. ☐ Cómo se confirma un éxito: toast, aviso en la página (como el de GOV.UK) o los dos (opciones abajo). Si hay toast, el de Base UI (`@base-ui/react/toast`, ya instalado en 1.9.0), no Sonner: shadcn usa Base UI por defecto desde julio de 2026 y su Toast nuevo se basa en él. Sonner (2.0.8) sigue bien en los proyectos que ya lo usan.
7. ☐ La escala de gravedad: la de NN/g, de 0 a 4, en los dos agentes, o `ux-auditor` con la de NN/g y `ui-ux-reviewer` con la suya (bloquea, confunde, pulido). Opciones abajo. Por ahora, la segunda: `ux-auditor` con la de NN/g y `ui-ux-reviewer` sin cambios.

#### Opciones de las decisiones 6 y 7

Cómo se confirma un éxito:

| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| Toast | El de Base UI, con `role="status"` | No ocupa sitio. Es lo habitual en apps, y shadcn ya lo hace con Base UI | Desaparece: lo que no se lee a tiempo se pierde. GOV.UK confirma de otra forma. Falta comprobar cómo cumple los SC 2.2.1 y 4.1.3 |
| Aviso en la página | Como el aviso verde de GOV.UK (*notification banner*), que confirma que pasó lo que la persona esperaba y desaparece al pasar a otra página. Con la clase `.notice`, que ya existe | Patrón probado con personas. Se queda hasta cambiar de página. No necesita JavaScript | Ocupa sitio. Si aparece sin cambiar de página, empuja el contenido (CLS) |
| Los dos | Aviso en la página tras redirigir (crear, borrar) y toast al guardar sin cambiar de página | Cada uno donde mejor funciona | Dos patrones que mantener |

Qué escala de gravedad usan los revisores:

| Opción | A favor | En contra |
|---|---|---|
| La de NN/g, de 0 a 4 por problema: 0, no es un problema; 1, cosmético; 2, menor; 3, mayor; 4, catástrofe | Es el estándar, y la rúbrica adaptada de Impeccable puede usarla tal cual | `ui-ux-reviewer` usa otra |
| La de `ui-ux-reviewer`: bloquea, confunde y pulido | Ya está en uso | No es estándar. Encaja aproximadamente: bloquea ≈ 4, confunde ≈ 3, pulido ≈ 1-2 |

### Resultado de las evaluaciones (07/12/2026)

Registradas en HER-1 (`research/tools/2026-12-07_impeccable-ux-rubric.sql` y `research/tools/2026-12-07_nielsen-community-skills.sql`), cargadas en local el 07/12/2026; en hosted, pendientes de tu aprobación. Los estándares de la tabla «Estándares de referencia» se comprobaron en sus fuentes ese mismo día.

| Herramienta (commit) | Recomendación | Favorables | Por qué |
|---|---|---|---|
| Impeccable, rúbrica de `critique` y `harden` (`d94baf8`) | Adoptar con condiciones: copiar dos archivos, traducidos y adaptados, con su atribución; sin instalar nada | 8 de 8 | Los nombres de las heurísticas coinciden con NN/g, dice qué mirar y cómo puntuar cada una, y `harden` trae los estados. Hay que cambiar su gravedad P0–P3 por la de NN/g y quitar su veredicto de dirección visual. Corrige la evaluación del 06/12, que daba `critique` por cubierto |
| wondelai/skills, `ux-heuristics` (`436074a`) | Rechazar como base; segunda fuente | 6 de 8 | La mejor de la comunidad, pero repite a Impeccable sin los estados y se activa sola con muchas frases |
| Owl-Listener/designer-skills, `heuristic-evaluation` (`42241ae`) | Rechazar | 5 de 8 | 41 líneas: demasiado escueta |
| dembrandt/dembrandt-skills, `nielsen-usability-heuristics` (`6e0a27d`) | Rechazar | 5 de 8 | Guía para diseñar, no método para auditar; se carga con cualquier `.tsx` |
| mastepanoski/claude-skills, `nielsen-heuristics-audit` (`ac30238`) | Rechazar | 5 de 8 | Pensada para una persona y sin cambios en el último mes |

Se descartaron sin leer, por actividad, licencia o porque se movieron: glebis, RoleModel, yanacuti1121, michelemarri, popey, geekatron y jeffreytse. No se leyó ghaida/intent.

## Implementación estándar: matriz de estados

Cada acción y cada pantalla pasa por estos estados. La columna «Hoy» es la auditoría de abajo, resumida.

| # | Estado | Estándar | Hoy | Implementación propuesta |
|---|---|---|---|---|
| 1 | Navegar (la página carga) | H1; límite de 1 s; `loading.js` | Nada | Un `loading.tsx` con un esqueleto que ocupe lo mismo que la página (CLS ≤ 0,1). El layout de `(app)` no lee datos, así que se ve al instante |
| 2 | Enviar (esperando al servidor) | H1; Vercel «spinner during request»; SC 4.1.3 | Botón deshabilitado y «…» | `SubmitButton` con icono que gira (quieto con `prefers-reduced-motion`). `aria-busy` y `focusableWhenDisabled` ya están |
| 3 | Éxito en la misma página | H1; SC 4.1.3; SC 2.2.1 | «Guardado.» fijo al final del formulario Un aviso con `role="status"` y texto concreto («Precio añadido»): toast o en la página, según la decisión 6. Si es un toast, se cierra solo, pero se pausa con el puntero o el foco |
| 4 | Éxito que cambia de página (crear, borrar) | H1; aviso de éxito de GOV.UK | Nada Un aviso en la página de destino (decisión 6), que desaparece al pasar a otra página. La acción deja un aviso de un solo uso (una cookie breve) y un componente lo muestra |
| 5 | Error de validación | SC 3.3.1; SC 3.3.3; resumen de errores de GOV.UK | ✅ Junto al campo y foco en el primero | Se queda así. Un resumen arriba solo en los formularios largos (evaluación sensorial) |
| 6 | Error del servidor o de red | H9; SC 3.3.3 | `role="alert"` al final del formulario Se queda junto al formulario, que es donde lo busca la persona, con «Reintentar» cuando aplique. Nunca solo en un aviso que se cierra solo |
| 7 | Error inesperado | H9 | La página de error de Next, en inglés | `error.tsx` con «Reintentar» (`reset`) y `global-error.tsx` |
| 8 | No encontrado | H9; H4 | El 404 de Next, en inglés | `not-found.tsx` en español, con vuelta a Proyectos o Productos |
| 9 | Lista vacía | H1; H10 | ✅ Texto y siguiente acción | Se queda así |
| 10 | Buscar o filtrar | H1 | La lista anterior sigue sin ninguna señal | La lista se atenúa y lleva `aria-busy` mientras llegan los resultados. Por investigar: cómo saber el estado pendiente con `next/form` y si `loading.tsx` reemplaza la página al cambiar `?q=` (se perdería el foco del buscador) |
| 11 | Confirmar un borrado | H3; H5; APG `alertdialog` | `window.confirm`, con los botones y el idioma del navegador | `AlertDialog` de Base UI con «Borrar» y «Cancelar». Deshacer no: exigiría borrado lógico en la base |
| 12 | Salir con cambios sin guardar | H5; Vercel | Nada | Aviso `beforeunload` en los formularios largos |
| 13 | Sin conexión | H1; H9 | Nada | `useOffline` (experimental en Next 16.5) para un aviso. Pesa en la captura, que se hace en la tienda, donde puede no haber cobertura |
| 14 | Espera larga (subir fotos) | Límite de 10 s; H1 | «…» en el botón | Progreso por foto. supabase-js no informa del progreso en `upload`; la subida reanudable (TUS) sí |
| 15 | Foco tras borrar una fila | SC 2.4.3 | Probablemente cae en `<body>`, porque la fila desaparece con su botón | Llevar el foco al encabezado de la sección o a la fila siguiente |

## Auditoría estática (07/12/2026)

Alcance: estática, sobre el código de `main` en `1a56e92`, centrada en los estados y en la respuesta del sistema. No se recorrió la app en el navegador ni se puntuaron las 10 heurísticas: eso le toca a `ux-auditor` cuando exista. La gravedad usa la escala de `ui-ux-reviewer`: **bloquea**, **confunde** y **pulido**.

| # | Hallazgo | Dónde | Estándar | Gravedad |
|---|---|---|---|---|
| U1 | Ninguna de las 12 páginas tiene estado de carga: tras un clic no cambia nada hasta que llega la página | `src/app/**`: sin `loading.tsx` ni `<Suspense>` | H1; límite de 1 s | Confunde |
| U2 | Un error inesperado muestra la página de Next, en inglés y sin el estilo de la app | Sin `error.tsx` ni `global-error.tsx` | H9 | Confunde |
| U3 | Lo mismo con «no encontrado», aunque 6 páginas llaman a `notFound()` | Sin `not-found.tsx` | H9; H4 | Confunde |
| U4 | Crear y borrar terminan sin confirmación: la persona aterriza en otra página y debe deducir qué pasó | `src/core/products/actions.ts:41,71`, `src/core/projects/actions.ts:23`, `src/modules/food/experiments/actions.ts:26,121` y `src/modules/food/formulations/actions.ts:29,57,74` | H1 | Confunde |
| U5 | Buscar o filtrar deja la lista anterior a la vista, sin señal, hasta que llega la nueva: parece que los resultados ya cambiaron | `src/shared/ui/search-field.tsx`, `src/shared/ui/filter-select.tsx` | H1 | Confunde |
| U6 | «Guardado.» es el mismo texto para toda acción, sale al final del formulario (a veces fuera de la vista) y no se va | `src/shared/ui/form.tsx:80` | H1 | Pulido |
| U7 | El botón pendiente solo añade «…» | `src/shared/ui/form.tsx:313`, `src/core/auth/login-form.tsx:134` | H1; Vercel | Pulido |
| U8 | Borrar pregunta con `window.confirm`: botones y textos del navegador, fuera del diseño | `src/shared/ui/form.tsx:67` | H4; APG `alertdialog` | Pulido |
| U9 | Ningún formulario avisa al salir con cambios sin guardar | `src/`: sin `beforeunload` | H5; Vercel | Pulido |
| U10 | Tras borrar una fila de una lista, el foco probablemente cae en `<body>` (por verificar con teclado) | Los `DeleteButton` de listas: áreas (`src/app/(app)/page.tsx:253`), capturas (`src/app/(app)/products/captures/page.tsx:132`), ingredientes (`src/app/(app)/projects/[projectId]/formulations/[formulationId]/page.tsx:221`) y evaluaciones del informe (`src/modules/food/experiments/report/capture.tsx:88`) | SC 2.4.3 | Por verificar |
| U11 | La subida de fotos no muestra progreso | `src/core/products/capture-form.tsx:142` | Límite de 10 s; H1 | Pulido |
| U12 | Nada avisa si se pierde la conexión, y la captura se hace en la tienda | Sin `useOffline` ni `navigator.onLine` | H1; H9 | Pulido |

**Lo que ya cumple** (para no perderlo al cambiar):

- Los errores de validación salen junto al campo y el foco va al primero: `src/shared/ui/form.tsx:51`.
- Lo escrito se conserva si el servidor rechaza el envío, porque se envía en una transición.
- Las listas vacías dicen qué hacer: proyectos, productos, capturas, experimentos e hipótesis.
- La captura avisa con «Preparando…» por foto y con un `role="status"` para el lector de pantalla, y al guardar lleva el foco al mensaje: `src/core/products/capture-form.tsx:70`.
- `SubmitButton` sigue enfocable mientras envía y anuncia `aria-busy`.
- La lista de productos anuncia su recuento con `role="status"`.

**Causa raíz:** DESIGN.md no tiene regla de estados y la app no tiene componente de aviso. Ningún revisor mira los estados transitorios. Y lo que falta no aparece en ningún diff.

## Auditoría con ux-auditor (07/12/2026)

La primera de `ux-auditor`, contra [ux-rubric.md](ux-rubric.md), en la app local (`pnpm dev`) con el usuario local.

**Qué se recorrió:** las 7 tareas en escritorio (1280 × 800) y en el móvil (390 × 844), y el reflujo a 320 px en cinco pantallas. Red lenta (3 s en las peticiones `rsc` y `next-action`) en las tareas 1, 2, 3, 4 y 7, y sin conexión en la captura y en un precio. Solo teclado en la evaluación sensorial, el comparador, «Nuevo producto» y «Quitar», y los casos límite de la rúbrica.

**Lo que quedó fuera:** modo oscuro, Cuenta y passkeys, áreas, imprimir, un lector de pantalla y un zoom reales, un Android real, el build de producción y medir el CLS. Tampoco se guardó ninguna decisión de herramienta, porque eran datos existentes.

### Heurísticas

| # | Heurística | Nota | Qué la sube un punto |
|---|---|---|---|
| H1 | Visibilidad del estado del sistema | 2 | U1 y U4; después, U5 |
| H2 | Relación con el mundo real | 3 | U2 y U3 (páginas en español) y A5 |
| H3 | Control y libertad | 2 | A2 y U9; después, A9 |
| H4 | Consistencia y estándares | 3 | A6 y U8 |
| H5 | Prevención de errores | 2 | A2, A8 y U9 |
| H6 | Reconocer antes que recordar | 3 | A12 y A10 |
| H7 | Flexibilidad y eficiencia | 3 | A3 |
| H8 | Diseño estético y minimalista | 3 | A10 y A14 |
| H9 | Reconocer y recuperarse de errores | 2 | A1 y U2. La validación de campos es de 4, pero el error de red y el inesperado son de 0 a 1 |
| H10 | Ayuda y documentación | 3 | A11, A18 y A8 |

**Carga cognitiva moderada** (2 o 3 fallos) en cuatro pantallas: Productos (6 opciones en «Último precio»; en el móvil, el primer producto empieza a 505 px), el proyecto HER-1 (la tabla empieza a 1865 px, 32 filas sin agrupar), «Registrar evaluación sensorial» (9 preguntas, 2792 px en el móvil) y la evaluación de herramienta. Las demás, baja.

### Hallazgos

Gravedad de 0 a 4, de NN/g. Rutas relativas a la raíz del repo.

| ID | Hallazgo | Dónde | Estándar | Gr. |
|---|---|---|---|---|
| A1 | Sin conexión, «Guardar captura» o «Añadir precio» tumban la página: sale la de Next, en inglés, y se pierden las fotos, el nombre, la nota y el precio escrito. En la tienda es el caso normal | `src/core/products/capture-form.tsx:107-115` (sin `catch`), `src/shared/ui/form.tsx:65-70` | H9, H1; SC 3.3.3. La guía de Next: el formulario debe atrapar el error, o `experimental.useOffline`, que espera y reintenta (`node_modules/next/dist/docs/app/guides/offline-support.md`) | 4 |
| A2 | Un precio mal tecleado queda para siempre: no se edita ni se borra, entra en los costes y nada avisa antes. La base sí deja borrar precios (`grant … delete`, sin trigger): la regla «los precios solo se añaden» vive solo en la app | `src/core/products/actions.ts:74`, `supabase/migrations/20261127015450_research_core.sql:253` | H3, H5; SC 3.3.4 | 3 |
| A3 | «Nuevo producto» y «Nuevo proyecto» bajan al formulario, pero el foco se queda arriba | `src/app/(app)/products/page.tsx:68-73`, `src/app/(app)/page.tsx:79` | H7; SC 2.4.3 | 2 |
| A4 | Un id mal formado da «A server error occurred», sin la barra de la app. Una pestaña vieja o volver atrás tras borrar muestra la página borrada entera; al guardar, la sustituye el 404 en inglés y se pierde lo escrito | `src/app/(app)/products/[productId]/page.tsx:57-60` (sin validar el id) y las demás páginas con id | H9, H4 | 2 |
| A5 | «No se puede borrar: otros registros dependen de este» llega después de confirmar y no dice cuáles. «Ya existe un registro con esos datos» no dice qué. Lo no previsto sale en inglés | `src/shared/forms.ts:66-72, 105`, `src/core/products/capture-actions.ts:76, 88` | H9, H5; SC 3.3.3 | 2 |
| A6 | Un obligatorio vacío muestra la burbuja del navegador, en su idioma y efímera; lo demás sale junto al campo. `min="0"` deja pasar un 0 que rechaza el servidor. Solo la captura marca lo opcional | `src/core/products/product-fields.tsx:25, 51` y los demás `required` | H4, H9; SC 3.3.1; GOV.UK *validation* | 2 |
| A7 | Se ofrece «Nuevo experimento» en un proyecto sin recetas, con la lista vacía | `src/modules/food/experiments/experiments-section.tsx:95-109` | H5, H10 | 2 |
| A8 | Dar de alta un experimento «Realizado» congela la receta y el alta no lo dice (la edición sí) | `src/modules/food/experiments/experiment-fields.tsx:86-96` | H5, H10 | 2 |
| A9 | Un proyecto no se puede borrar (queda con su clave), ni corregir un proveedor mal escrito | `src/core/projects/actions.ts`; no hay pantalla de proveedores | H3 | 2 |
| A10 | En HER-1, la tabla de evaluaciones empieza a 1865 px, bajo las conclusiones, sin filtro «Sin decidir» | `src/app/(app)/projects/[projectId]/page.tsx:99-111`, `src/modules/tools/evaluations-section.tsx:40-131` | H6, H8 | 2 |
| A11 | El alta de experimento pide «Hipótesis que pone a prueba», pero la app no deja crear hipótesis, y el vacío no dice cómo se añaden | `src/core/findings/evidence-section.tsx:46-48` | H10, H6 | 2 |
| A12 | Capturas sin miniaturas: «Producto N» no dice qué foto era (ya pendiente en `docs/product-capture.md`) | `src/app/(app)/products/captures/page.tsx:91-105` | H6 | 2 |
| A13 | Un nombre largo sin espacios desborda el `h1` en el móvil (la página mide 1725 px de ancho) | `src/app/(app)/projects/[projectId]/formulations/[formulationId]/page.tsx:89`, `src/app/(app)/products/[productId]/page.tsx:82` | H8; SC 1.4.10 | 1 |
| A14 | En la evaluación, «Decisión» sale tres veces seguidas, y el formulario va antes de las comprobaciones | `src/app/(app)/projects/[projectId]/evaluations/[evaluationId]/page.tsx:150-164, 234-284` | H8, H2 | 1 |
| A15 | El informe dice «falta 1 precio» sin aclarar que hay uno posterior a la fecha del experimento | `src/app/(app)/projects/[projectId]/experiments/[experimentId]/page.tsx:168` | H2, H10 | 1 |
| A16 | «1 notas registradas» | mismo archivo, `:179` | H2 | 1 |
| A17 | La unidad se llama «unidad»; el glosario dice «ud.» | `src/core/products/schema.ts:11` | H4 | 1 |
| A18 | «Aún no hay recetas.» no dice el siguiente paso; Ingredientes vacío pinta solo la cabecera | `src/modules/food/formulations/formulations-section.tsx:59-60` | H10 | 1 |
| A19 | En Proyectos, los filtros esperan al botón y recargan la página; en Productos se aplican al elegir | `src/app/(app)/page.tsx:84-140` | H4 | 1 |
| A20 | En el móvil, al llegar a «Añadir precio» el nombre del producto queda fuera de la vista | `src/app/(app)/products/page.tsx:59-75, 192` | H7 | 1 |
| A21 | Cada opción de las escalas mide 36 px de alto, menos de los 44 px de DESIGN.md | `src/shared/ui/form.tsx:231` | H7; DESIGN.md | 1 |

### Seguimiento de la auditoría estática

Las doce siguen. U10 queda verificado: tras «Quitar», el foco cae en `<body>`. U12 es peor de lo previsto: sin red no solo falta el aviso, se pierde lo hecho (A1, gravedad 4). Gravedad de NN/g: U1 3, U2 3, U3 2, U4 2, U5 2, U6 2, U7 1, U8 1, U9 2, U10 2, U11 2, U12 4.

### Lo que funciona

- La validación del servidor sale junto al campo, lleva el foco al primero y conserva lo escrito.
- `SubmitButton` sigue enfocable, anuncia que trabaja y evita el doble envío.
- Se registran varios seguidos sin empezar de nuevo:
  - en el precio, se vacía solo el importe y se quedan el proveedor y la fecha;
  - la evaluación queda lista para el siguiente evaluador.
- La captura:
  - el botón queda al alcance del pulgar;
  - el foco va a «Guardado como…»;
  - el botón espera, enfocable, diciendo qué falta.
- Las reglas de la base se explican: el tamaño bloqueado, «Crear versión nueva» en una receta congelada y las limitaciones del informe.
- El comparador funciona con teclado y en el móvil, su URL se puede guardar y no dice «mejor» con n = 1.
- La búsqueda ignora los acentos y anuncia el recuento. Hay migas y «Saltar al contenido», y el reflujo a 320 px funciona (salvo A13).

### Para decidir

1. **Corregir un precio (A2):** anularlo con motivo, borrarlo, o solo avisar si se aleja del último. Sea cual sea, la regla va a la base, como pide CLAUDE.md.
2. **Sin red (A1):** atrapar el error junto al formulario, o activar `experimental.useOffline` con un aviso de «Esperando conexión».
3. **Cómo se confirma un éxito** (decisión 6): casi todos los éxitos redirigen (crear y borrar), y ahí encaja el aviso en la página de GOV.UK. Los que no redirigen (precio, notas, evaluación) piden algo visible junto a su botón.
4. **Validación del navegador o propia (A6):** GOV.UK la apaga; DESIGN.md no dice nada.
5. **Borrar proyectos y proveedores (A9):** ¿archivar basta? ¿Cómo se corrige un proveedor?
6. **Hipótesis (A11):** crearlas desde la app o explicar que se cargan por script.
7. **Evaluación de herramienta:**
   - ¿la decisión va antes o después de las comprobaciones (A14)?
   - ¿se guarda un motivo cuando no coincide con la recomendación?
8. **Cata a ciegas:** el formulario de evaluación va después de la tabla «Notas por evaluador» (`src/app/(app)/projects/[projectId]/experiments/[experimentId]/page.tsx:191-210`). Si el móvil pasa de mano en mano, quien prueba después ve lo que puntuaron los anteriores.
9. **Escala de agrado:** va de 9 a 1, así que con las flechas, «abajo» es «peor». ¿Se queda así?

### Sobre la rúbrica

Lo que le faltó a `ux-auditor` para juzgar. **Decidido por el usuario el 07/12/2026:** R1 a R8 entran en [ux-rubric.md](ux-rubric.md) y R9 en la definición del agente (`.claude/agents/ux-auditor.md`). En R7 se eligió el peor caso que afecta a una tarea principal, diciendo la diferencia.

| # | Propuesta | Por qué |
|---|---|---|
| R1 | Perder trabajo (fotos, texto escrito) es gravedad 3 o 4 por regla | La escala de NN/g no lo nombra; A1 dependió del criterio del auditor |
| R2 | Estado «Guardar algo que no se puede deshacer» (un precio, «Realizado», que congela la receta), con SC 3.3.4 | Está en los estándares, no en la tabla de estados |
| R3 | Estado «Página vieja» (volver atrás tras borrar, dos pestañas): qué debe ver la persona | Los casos límite lo nombran sin decir qué se espera |
| R4 | En «No encontrado», también la URL mal copiada (id mal formado) | Sale A4 |
| R5 | El foco tras abrir un formulario desde un enlace o un ancla, no solo tras borrar | Sale A3 |
| R6 | Persona «Quien prueba»: familia y amigos que reciben el móvil para puntuar (`docs/vision.md`) | Sin ella no salía la cata a ciegas (punto 8) |
| R7 | Cómo se puntúa una heurística desigual: media o peor caso | En H9, la validación es de 4 y el error de red de 0 |
| R8 | Casos límite: un `select` con muchas opciones y fechas que cambian un cálculo | Salen la carga de la receta y A15 |
| R9 | Cómo medir el CLS (un `PerformanceObserver` de `layout-shift` con `run-code`) | La rúbrica lo pide sin decir cómo |

Lo que sobró o rindió poco: «Espera larga» solo aplica a la captura, los acentos, la «ñ» y el emoji pasaron sin problemas, y H10 se solapa con «Lista vacía».

**Datos de la prueba:** todo lo creado se borró. El proyecto ALI-2 «UX prueba proyecto» y el proveedor «UX tienda», que la app no deja borrar (A9), se borraron por SQL en local. La clave ALI-2 vuelve a estar libre, porque se calcula como la mayor más uno.

## Orden propuesto

1. ✅ Agentes (07/12/2026): `ui-ux-reviewer` revisa los estados y lo que falta; `ux-auditor` audita contra [ux-rubric.md](ux-rubric.md). Las evaluaciones están en HER-1 local; falta hosted.
2. ✅ Primera auditoría con `ux-auditor` (07/12/2026, arriba).
3. ✅ La rúbrica: R1 a R8 añadidos y R9 en el agente (07/12/2026).
4. Decidir los puntos de «Para decidir» y las decisiones 4 a 7.
5. DESIGN.md: la sección «Estados y respuesta». Si el toast o el esqueleto necesitan un aspecto propio, una ronda de Stitch antes del código.
6. Construir, cada paso en su commit y con su e2e y sus capturas:
   1. no perder trabajo sin red (A1, gravedad 4) y `error.tsx` (U2);
   2. `loading.tsx` y `not-found.tsx`, con los ids validados (U1, U3 y A4);
   3. avisos de éxito, también tras redirigir, y `SubmitButton` con icono (U4, U6 y U7);
   4. la regla de los precios en la base y cómo corregir uno (A2), según se decida;
   5. el diálogo de borrado, el foco tras borrar y al abrir un formulario (U8, U10 y A3);
   6. búsqueda pendiente y cambios sin guardar (U5 y U9);
   7. los hallazgos de gravedad 1 y 2 que queden (A5 a A21) y el progreso de las fotos (U11).
