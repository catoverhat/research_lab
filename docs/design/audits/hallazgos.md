# Registro de hallazgos de UX

Cada hallazgo de las auditorías, con un ID que no cambia ni se reutiliza. Cómo se lleva, en el [README](README.md). Gravedad de 0 a 4 de NN/g, la de la última comprobación. Origen: el ID que tuvo en su informe, en [la estática del 07/12/2026](2026-12-07_estatica.md) (U) o en [la de `ux-auditor` del 07/12/2026](2026-12-07_ux-auditor.md) (A).

**Abiertos el 07/12/2026:** 32 (gravedad 4: 1; 3: 3; 2: 17; 1: 11). Corregidos: 0. Descartados: 1.

| ID | Origen | Hallazgo | Dónde | Estándar | Gr. | Estado |
|---|---|---|---|---|---|---|
| UX-001 | U1 | Ninguna página tiene estado de carga: tras un clic no cambia nada hasta que llega la página | `src/app/**`: sin `loading.tsx` ni `<Suspense>` | H1; límite de 1 s | 3 | Abierto (07/12/2026) |
| UX-002 | U2 | Un error inesperado muestra la página de Next, en inglés y sin el estilo de la app | Sin `error.tsx` ni `global-error.tsx` | H9 | 3 | Abierto (07/12/2026) |
| UX-003 | U3 | «No encontrado» muestra el 404 de Next, en inglés, también tras actuar en una pestaña vieja | Sin `not-found.tsx` | H9; H4 | 2 | Abierto (07/12/2026) |
| UX-004 | U4 | Crear y borrar terminan sin confirmación y con el foco en `<body>` | `src/core/products/actions.ts:41,71`, `src/core/projects/actions.ts:23`, `src/modules/food/experiments/actions.ts:26,121`, `src/modules/food/formulations/actions.ts:29,57,74` | H1 | 2 | Abierto (07/12/2026) |
| UX-005 | U5 | Buscar o filtrar deja la lista anterior a la vista, sin señal, hasta que llega la nueva | `src/shared/ui/search-field.tsx`, `src/shared/ui/filter-select.tsx` | H1 | 2 | Abierto (07/12/2026) |
| UX-006 | U6 | «Guardado.» es igual para toda acción, sale al final del formulario y no se va | `src/shared/ui/form.tsx:80` | H1 | 2 | Abierto (07/12/2026) |
| UX-007 | U7 | El botón pendiente solo añade «…» | `src/shared/ui/form.tsx:313`, `src/core/auth/login-form.tsx:134` | H1; Vercel | 1 | Abierto (07/12/2026) |
| UX-008 | U8 | Borrar pregunta con `window.confirm`, con botones y textos del navegador | `src/shared/ui/form.tsx:67` | H4; APG `alertdialog` | 1 | Abierto (07/12/2026) |
| UX-009 | U9 | Ningún formulario avisa al salir con cambios sin guardar | `src/`: sin `beforeunload` | H5; Vercel | 2 | Abierto (07/12/2026) |
| UX-010 | U10 | Tras borrar una fila de una lista, el foco cae en `<body>` (verificado) | Los `DeleteButton` de listas: `src/app/(app)/page.tsx:253`, `src/app/(app)/products/captures/page.tsx:132`, `src/app/(app)/projects/[projectId]/formulations/[formulationId]/page.tsx:221`, `src/modules/food/experiments/report/capture.tsx:88` | SC 2.4.3 | 2 | Abierto (07/12/2026) |
| UX-011 | U11 | La subida de fotos tarda unos 10 s sin progreso | `src/core/products/capture-form.tsx:142` | Límite de 10 s; H1 | 2 | Abierto (07/12/2026) |
| UX-012 | U12 | Nada avisa si se pierde la conexión | Sin `useOffline` ni `navigator.onLine` | H1; H9 | 4 | Descartado (07/12/2026): duplicado de UX-013, que incluye el aviso |
| UX-013 | A1 | Sin conexión, guardar una captura o un precio tumba la página (la de Next, en inglés) y se pierden las fotos y lo escrito | `src/core/products/capture-form.tsx:107-115`, `src/shared/ui/form.tsx:65-70` | H9, H1; SC 3.3.3; guía de Next (*offline support*) | 4 | Abierto (07/12/2026) |
| UX-014 | A2 | Un precio mal tecleado no se corrige ni se borra y nada avisa antes; la base sí deja borrarlo (la regla vive solo en la app) | `src/core/products/actions.ts:74`, `supabase/migrations/20261127015450_research_core.sql:253` | H3, H5; SC 3.3.4 | 3 | Abierto (07/12/2026) |
| UX-015 | A3 | «Nuevo producto» y «Nuevo proyecto» bajan al formulario, pero el foco se queda arriba | `src/app/(app)/products/page.tsx:68-73`, `src/app/(app)/page.tsx:79` | H7; SC 2.4.3 | 2 | Abierto (07/12/2026) |
| UX-016 | A4 | Un id mal formado da un error de servidor sin la barra de la app; una página vieja se ve entera y al guardar se pierde lo escrito | `src/app/(app)/products/[productId]/page.tsx:57-60` y las demás páginas con id | H9, H4 | 2 | Abierto (07/12/2026) |
| UX-017 | A5 | Mensajes que no dicen qué hacer («otros registros dependen de este», «ya existe un registro») o salen en inglés | `src/shared/forms.ts:66-72,105`, `src/core/products/capture-actions.ts:76,88` | H9, H5; SC 3.3.3 | 2 | Abierto (07/12/2026) |
| UX-018 | A6 | Los obligatorios vacíos muestran la burbuja del navegador; `min="0"` deja pasar un 0; lo opcional casi nunca se marca | `src/core/products/product-fields.tsx:25,51` y los demás `required` | H4, H9; SC 3.3.1 | 2 | Abierto (07/12/2026) |
| UX-019 | A7 | «Nuevo experimento» se ofrece sin recetas, con la lista vacía | `src/modules/food/experiments/experiments-section.tsx:95-109` | H5, H10 | 2 | Abierto (07/12/2026) |
| UX-020 | A8 | El alta de un experimento «Realizado» congela la receta sin decirlo | `src/modules/food/experiments/experiment-fields.tsx:86-96` | H5, H10 | 2 | Abierto (07/12/2026) |
| UX-021 | A9 | No se puede borrar un proyecto ni corregir un proveedor mal escrito | `src/core/projects/actions.ts`; sin pantalla de proveedores | H3 | 2 | Abierto (07/12/2026) |
| UX-022 | A10 | En HER-1, la tabla de evaluaciones empieza a 1865 px y no tiene filtro «Sin decidir» | `src/app/(app)/projects/[projectId]/page.tsx:99-111`, `src/modules/tools/evaluations-section.tsx:40-131` | H6, H8 | 2 | Abierto (07/12/2026) |
| UX-023 | A11 | Se pide una hipótesis, pero la app no deja crearlas ni dice cómo se añaden | `src/core/findings/evidence-section.tsx:46-48` | H10, H6 | 2 | Abierto (07/12/2026) |
| UX-024 | A12 | Capturas sin miniaturas | `src/app/(app)/products/captures/page.tsx:91-105` | H6 | 2 | Abierto (07/12/2026) |
| UX-025 | A13 | Un nombre largo sin espacios desborda el `h1` en el móvil | `src/app/(app)/projects/[projectId]/formulations/[formulationId]/page.tsx:89`, `src/app/(app)/products/[productId]/page.tsx:82` | H8; SC 1.4.10 | 1 | Abierto (07/12/2026) |
| UX-026 | A14 | «Decisión» sale tres veces seguidas y el formulario va antes de las comprobaciones | `src/app/(app)/projects/[projectId]/evaluations/[evaluationId]/page.tsx:150-164,234-284` | H8, H2 | 1 | Abierto (07/12/2026) |
| UX-027 | A15 | «Falta 1 precio» sin aclarar que hay uno posterior al experimento | `src/app/(app)/projects/[projectId]/experiments/[experimentId]/page.tsx:168` | H2, H10 | 1 | Abierto (07/12/2026) |
| UX-028 | A16 | «1 notas registradas» | mismo archivo, `:179` | H2 | 1 | Abierto (07/12/2026) |
| UX-029 | A17 | La unidad se llama «unidad»; el glosario dice «ud.» | `src/core/products/schema.ts:11` | H4 | 1 | Abierto (07/12/2026) |
| UX-030 | A18 | Recetas, experimentos e ingredientes vacíos no dicen el siguiente paso | `src/modules/food/formulations/formulations-section.tsx:59-60` | H10 | 1 | Abierto (07/12/2026) |
| UX-031 | A19 | Los filtros de Proyectos esperan al botón y recargan la página; los de Productos se aplican al elegir | `src/app/(app)/page.tsx:84-140` | H4 | 1 | Abierto (07/12/2026) |
| UX-032 | A20 | En el móvil, al llegar a «Añadir precio» el nombre del producto queda fuera de la vista | `src/app/(app)/products/page.tsx:59-75,192` | H7 | 1 | Abierto (07/12/2026) |
| UX-033 | A21 | Las opciones de las escalas miden 36 px de alto, menos de los 44 px de DESIGN.md | `src/shared/ui/form.tsx:231` | H7; DESIGN.md | 1 | Abierto (07/12/2026) |
