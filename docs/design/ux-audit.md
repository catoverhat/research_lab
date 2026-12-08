# UX: estándares, agentes y auditoría

Estado: **en revisión** (07/12/2026). Lo decidido y lo construido lleva ✅. Lo que queda por decidir son preguntas de CON-1 (Conocimiento), que se deciden una a una en la app, con su aplicación y su resultado (ver «Para decidir»).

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
6. ✅ Cómo se confirma un éxito: los dos (decidido por el usuario el 07/12/2026, pregunta 1 de CON-1). Aviso en la página tras redirigir (crear, borrar) y toast al guardar sin cambiar de página; hecho en `0311255`. Las opciones, abajo. Si hay toast, el de Base UI (`@base-ui/react/toast`, ya instalado en 1.9.0), no Sonner: shadcn usa Base UI por defecto desde julio de 2026 y su Toast nuevo se basa en él. Sonner (2.0.8) sigue bien en los proyectos que ya lo usan.
7. ☐ La escala de gravedad (pregunta 10 de CON-1): la de NN/g, de 0 a 4, en los dos agentes, o `ux-auditor` con la de NN/g y `ui-ux-reviewer` con la suya (bloquea, confunde, pulido). Opciones abajo. Por ahora, la segunda: `ux-auditor` con la de NN/g y `ui-ux-reviewer` sin cambios.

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

Registradas en HER-1 (`research/tools/2026-12-07_impeccable-ux-rubric.sql` y `research/tools/2026-12-07_nielsen-community-skills.sql`), cargadas en local y en hosted el 07/12/2026. Los estándares de la tabla «Estándares de referencia» se comprobaron en sus fuentes ese mismo día.

| Herramienta (commit) | Recomendación | Favorables | Por qué |
|---|---|---|---|
| Impeccable, rúbrica de `critique` y `harden` (`d94baf8`) | Adoptar con condiciones: copiar dos archivos, traducidos y adaptados, con su atribución; sin instalar nada | 8 de 8 | Los nombres de las heurísticas coinciden con NN/g, dice qué mirar y cómo puntuar cada una, y `harden` trae los estados. Hay que cambiar su gravedad P0–P3 por la de NN/g y quitar su veredicto de dirección visual. Corrige la evaluación del 06/12, que daba `critique` por cubierto |
| wondelai/skills, `ux-heuristics` (`436074a`) | Rechazar como base; segunda fuente | 6 de 8 | La mejor de la comunidad, pero repite a Impeccable sin los estados y se activa sola con muchas frases |
| Owl-Listener/designer-skills, `heuristic-evaluation` (`42241ae`) | Rechazar | 5 de 8 | 41 líneas: demasiado escueta |
| dembrandt/dembrandt-skills, `nielsen-usability-heuristics` (`6e0a27d`) | Rechazar | 5 de 8 | Guía para diseñar, no método para auditar; se carga con cualquier `.tsx` |
| mastepanoski/claude-skills, `nielsen-heuristics-audit` (`ac30238`) | Rechazar | 5 de 8 | Pensada para una persona y sin cambios en el último mes |

Se descartaron sin leer, por actividad, licencia o porque se movieron: glebis, RoleModel, yanacuti1121, michelemarri, popey, geekatron y jeffreytse. No se leyó ghaida/intent.

## Implementación estándar: matriz de estados

Cada acción y cada pantalla pasa por estos estados. La columna «Hoy» resume las auditorías del 07/12/2026; su estado actual está en el [registro](audits/hallazgos.md).

| # | Estado | Estándar | Hoy | Implementación propuesta |
|---|---|---|---|---|
| 1 | Navegar (la página carga) | H1; límite de 1 s; `loading.js` | Nada | Un `loading.tsx` con un esqueleto que ocupe lo mismo que la página (CLS ≤ 0,1). El layout de `(app)` no lee datos, así que se ve al instante |
| 2 | Enviar (esperando al servidor) | H1; Vercel «spinner during request»; SC 4.1.3 | Botón deshabilitado y «…» | `SubmitButton` con icono que gira (quieto con `prefers-reduced-motion`). `aria-busy` y `focusableWhenDisabled` ya están |
| 3 | Éxito en la misma página | H1; SC 4.1.3; SC 2.2.1 | «Guardado.» fijo al final del formulario | Un aviso con `role="status"` y texto concreto («Precio añadido»): toast o en la página, según la decisión 6. Si es un toast, se cierra solo, pero se pausa con el puntero o el foco |
| 4 | Éxito que cambia de página (crear, borrar) | H1; aviso de éxito de GOV.UK | Nada | Un aviso en la página de destino (decisión 6), que desaparece al pasar a otra página. La acción deja un aviso de un solo uso (una cookie breve) y un componente lo muestra |
| 5 | Error de validación | SC 3.3.1; SC 3.3.3; resumen de errores de GOV.UK | ✅ Junto al campo y foco en el primero | Se queda así. Un resumen arriba solo en los formularios largos (evaluación sensorial) |
| 6 | Error del servidor o de red | H9; SC 3.3.3 | `role="alert"` al final del formulario | Se queda junto al formulario, que es donde lo busca la persona, con «Reintentar» cuando aplique. Nunca solo en un aviso que se cierra solo |
| 7 | Error inesperado | H9 | La página de error de Next, en inglés | `error.tsx` con «Reintentar» (`reset`) y `global-error.tsx` |
| 8 | No encontrado | H9; H4 | El 404 de Next, en inglés | `not-found.tsx` en español, con vuelta a Proyectos o Productos |
| 9 | Lista vacía | H1; H10 | ✅ Texto y siguiente acción | Se queda así |
| 10 | Buscar o filtrar | H1 | La lista anterior sigue sin ninguna señal | La lista se atenúa y lleva `aria-busy` mientras llegan los resultados. Por investigar: cómo saber el estado pendiente con `next/form` y si `loading.tsx` reemplaza la página al cambiar `?q=` (se perdería el foco del buscador) |
| 11 | Confirmar un borrado | H3; H5; APG `alertdialog` | `window.confirm`, con los botones y el idioma del navegador | `AlertDialog` de Base UI con «Borrar» y «Cancelar». Deshacer no: exigiría borrado lógico en la base |
| 12 | Salir con cambios sin guardar | H5; Vercel | Nada | Aviso `beforeunload` en los formularios largos |
| 13 | Sin conexión | H1; H9 | ✅ `ActionForm` atrapa el fallo de red y lo dice junto al botón; lo escrito y las fotos se quedan | Decidido (08/12/2026, pregunta 2 de CON-1) y aplicado: no se activa `useOffline` (experimental en Next 16.5). Reintenta la persona, a mano. Pesa en la captura, que se hace en la tienda, donde puede no haber cobertura |
| 14 | Espera larga (subir fotos) | Límite de 10 s; H1 | «…» en el botón | Progreso por foto. supabase-js no informa del progreso en `upload`; la subida reanudable (TUS) sí |
| 15 | Foco tras borrar una fila | SC 2.4.3 | Probablemente cae en `<body>`, porque la fila desaparece con su botón | Llevar el foco al encabezado de la sección o a la fila siguiente |

## Auditorías

Cada auditoría tiene su archivo en [audits/](audits/README.md) y sus hallazgos, un ID estable en el [registro](audits/hallazgos.md) (`UX-001`…). Allí está el detalle; aquí, solo el resumen y lo que hay que decidir.

| Fecha | Auditor | Alcance | Heurísticas (H1-H10) | Nuevos | Abiertos al terminar |
|---|---|---|---|---|---|
| 07/12/2026 | [Claude, estática](audits/2026-12-07_estatica.md) | Código, sin abrir la app | — | 12 (UX-001 a UX-012) | 12 |
| 07/12/2026 | [`ux-auditor`](audits/2026-12-07_ux-auditor.md) | 7 tareas en la app local, escritorio, móvil, teclado, red lenta y sin conexión | 2 · 3 · 2 · 3 · 2 · 3 · 3 · 3 · 2 · 3 | 21 (UX-013 a UX-033) | 32 (gravedad 4: 1; 3: 3; 2: 17; 1: 11) |

Sus propuestas sobre la rúbrica (R1 a R9) ya están aplicadas: R1 a R8 en [ux-rubric.md](ux-rubric.md) y R9 en el agente (decidido por el usuario el 07/12/2026).

**Causa raíz** (de la auditoría estática): DESIGN.md no tiene regla de estados y la app no tiene componente de aviso. Ningún revisor miraba los estados transitorios, y lo que falta no aparece en ningún diff.

### Para decidir (de la auditoría con `ux-auditor`)

Desde el 07/12/2026 cada punto es una pregunta de CON-1, con sus afirmaciones, sus opciones y la recomendación; el número entre paréntesis es el de la pregunta. Allí se registran la decisión, la aplicación y el resultado.

1. ✅ **Corregir un precio (UX-014, pregunta 3):** decidido (08/12/2026) y aplicado: se anula con su motivo, queda en el historial como anulado y deja de contar; la anulación es definitiva y la base impone que un precio no se edita ni se borra. Antes de guardar uno que es más del doble o menos de la mitad del último válido, la pantalla pregunta.
2. ✅ **Sin red (UX-013, pregunta 2):** decidido (08/12/2026) y aplicado: `ActionForm` atrapa el error de red, lo dice junto al botón y conserva lo escrito y las fotos. No se activa `experimental.useOffline`.
3. ✅ **Cómo se confirma un éxito** (decisión 6, pregunta 1): decidido y aplicado; falta su resultado. Casi todos los éxitos redirigen (crear y borrar), y ahí encaja el aviso en la página de GOV.UK. Los que no redirigen (precio, notas, evaluación) piden algo visible junto a su botón.
4. ✅ **Validación del navegador o propia (UX-018, pregunta 4):** decidido (08/12/2026) y aplicado: los formularios usan `Form` y `Field` de Base UI, que apagan la burbuja del navegador, comprueban las restricciones al enviar, llevan el foco al primer error y muestran un mensaje propio en español junto al campo; los errores del servidor salen en el mismo sitio. Lo que debe ser mayor que 0 lo dice antes de enviar (`positive`).
5. ✅ **Borrar proyectos y proveedores (UX-021, pregunta 5):** decidido (08/12/2026) y aplicado: solo se borra un proyecto vacío, sin liberar su clave (la base impide borrar uno con datos y el número de clave no retrocede); archivar sigue siendo lo normal para uno que ya no se usa. La pantalla «Proveedores» renombra, borra los que no tienen precios y une uno mal escrito con el bueno, con lo que sus precios pasan al bueno.
6. ✅ **Hipótesis (UX-023, pregunta 6):** decidido (08/12/2026) y aplicado: se crean desde la app, con un formulario (enunciado y razonamiento) en «Hipótesis y conclusiones» del proyecto, y se congelan al probarlas. La base impide cambiar el enunciado y el razonamiento en cuanto un experimento realizado la pone a prueba (su veredicto sí cambia), como la receta probada; hasta entonces se edita y, sin experimentos, se borra. Si el proyecto no tiene ninguna, el alta de experimento lo dice y enlaza al formulario.
7. **Evaluación de herramienta (pregunta 7):**
   - ¿la decisión va antes o después de las comprobaciones (UX-026)?
   - ¿se guarda un motivo cuando no coincide con la recomendación?
8. **Cata a ciegas (pregunta 8):** el formulario de evaluación va después de la tabla «Notas por evaluador» (`src/app/(app)/projects/[projectId]/experiments/[experimentId]/page.tsx:191-210`). Si el móvil pasa de mano en mano, quien prueba después ve lo que puntuaron los anteriores.
9. **Escala de agrado (pregunta 9):** va de 9 a 1, así que con las flechas, «abajo» es «peor». ¿Se queda así?

## Orden propuesto

1. ✅ Agentes (07/12/2026): `ui-ux-reviewer` revisa los estados y lo que falta; `ux-auditor` audita contra [ux-rubric.md](ux-rubric.md). Las evaluaciones están en HER-1, en local y en hosted.
2. ✅ Primera auditoría con `ux-auditor` (07/12/2026), guardada en [audits/](audits/README.md) con su registro.
3. ✅ La rúbrica: R1 a R8 añadidos y R9 en el agente (07/12/2026).
4. Decidir, una a una en CON-1, los puntos de «Para decidir» y las decisiones 4, 5 y 7. La 6 ya está decidida y aplicada (pregunta 1).
5. DESIGN.md: la sección «Estados y respuesta». Si el toast o el esqueleto necesitan un aspecto propio, una ronda de Stitch antes del código.
6. Construir, cada paso en su commit y con su e2e y sus capturas:
   1. no perder trabajo sin red (UX-013, gravedad 4; ✅ 08/12/2026, pregunta 2) y `error.tsx` (UX-002): `error.tsx` ✅ en `f905bce`;
   2. ✅ `loading.tsx` y `not-found.tsx`, con los ids validados (UX-001, UX-003 y UX-016), en `f905bce`;
   3. ✅ avisos de éxito, también tras redirigir, y `SubmitButton` con icono (UX-004, UX-006 y UX-007), en `f905bce` y `0311255`;
   4. ✅ la regla de los precios en la base y cómo corregir uno (UX-014; 08/12/2026, pregunta 3);
   5. ✅ el diálogo de borrado, el foco tras borrar y al abrir un formulario (UX-008, UX-010 y UX-015), en `f905bce`;
   6. ✅ búsqueda pendiente y cambios sin guardar (UX-005 y UX-009), en `f905bce`;
   7. los hallazgos de gravedad 1 y 2 que queden (UX-017 a UX-033) y el progreso de las fotos (UX-011): en parte en `f905bce`; el progreso de las fotos, sin hacer.
