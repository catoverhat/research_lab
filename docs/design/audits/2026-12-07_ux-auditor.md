---
fecha: 2026-12-07
auditor: ux-auditor
commit: 4faddf4
rubrica: ux-rubric.md antes de R1-R9 (Impeccable d94baf8, adaptada)
alcance: tareas 1-7 en escritorio (1280x800) y móvil (390x844), reflujo a 320 px, teclado, red lenta (3 s), sin conexión
heuristicas: { H1: 2, H2: 3, H3: 2, H4: 3, H5: 2, H6: 3, H7: 3, H8: 3, H9: 2, H10: 3 }
nuevos: 21
abiertos_por_gravedad: { 4: 1, 3: 3, 2: 17, 1: 11 }
---

# Auditoría de UX con ux-auditor (07/12/2026)

El informe completo de la primera ejecución de `ux-auditor`, tal como lo entregó. Solo se cambiaron las rutas (ahora relativas a la raíz del repo) y se añadió la nota sobre los datos al final. En el [registro](hallazgos.md), A1 a A21 son UX-013 a UX-033, y U1 a U12 (de la [auditoría estática](2026-12-07_estatica.md)) son UX-001 a UX-012. Las propuestas R1 a R9 de «Sobre la rúbrica» ya están aplicadas.

## 1. Qué se recorrió

La auditoría se hizo contra `http://localhost:3000`, con `pnpm dev` (el servidor que arrancó el líder) y el usuario local. Recorrí las 7 tareas en escritorio (1280 × 800) y en el móvil (390 × 844). También comprobé el reflujo a 320 px en cinco pantallas.

- **Red lenta:** retrasé 3 s las peticiones `rsc` y `next-action` en las tareas 1 (crear producto, añadir precio, buscar), 3 (crear proyecto), 4 (navegar) y 7 (borrar producto). En la tarea 2 retrasé también la subida a Storage.
- **Sin conexión:** probé la captura y un precio.
- **Solo con teclado:** la evaluación sensorial completa (tarea 4) y el comparador (tarea 5), más «Nuevo producto» (tarea 1) y «Quitar» un ingrediente (tarea 7).
- **Casos límite:** texto de más de 110 caracteres sin espacios, ñ, acentos y emoji, decimales, 0 en un campo que pide más de 0, un producto repetido, doble clic, dos pestañas, volver atrás tras borrar, ids que no existen o mal formados, y listas vacías, con una fila y con 32 filas.

| Tarea | Personas | Señales concretas |
|---|---|---|
| 1. Producto y precio | En la tienda, Con prisa, Teclado | Tras guardar, el precio se vacía y proveedor y fecha se quedan. «Nuevo producto» deja el foco arriba. Sin conexión se pierde lo escrito |
| 2. Captura | En la tienda, Probando los bordes | Sin conexión, la página cae y se pierden las fotos. Unos 10 s con solo «…» |
| 3. Proyecto y receta | Volviendo semanas después, Probando los bordes | Los vacíos no dicen el siguiente paso. Se puede abrir un experimento sin recetas. Un nombre largo rompe el móvil |
| 4. Experimento, evaluación e informe | Con prisa, Teclado, Volviendo | 13 Tabs para el formulario entero, y queda listo para el siguiente evaluador. Dar de alta un experimento «Realizado» congela la receta sin avisar |
| 5. Comparar | Volviendo, Teclado | Va bien con teclado y en el móvil, y la URL se puede guardar |
| 6. Decisión de herramienta | Volviendo, Con prisa | Las evaluaciones empiezan a 1865 px de la parte de arriba, sin filtro «Sin decidir» |
| 7. Borrar | Teclado, Probando los bordes | Diálogo nativo. Foco en `<body>`. Al volver atrás, lo borrado se ve como si existiera |

**Lo que quedó fuera:**
- el modo oscuro, Cuenta y las passkeys, las áreas, imprimir;
- un lector de pantalla real (solo miré roles y anuncios en el DOM) y un zoom real (usé el ancho de 320 px);
- un Android real (cámara, cambiar de app);
- un `next build` (las páginas de error integradas son las mismas, `node_modules/next/dist/client/components/builtin/global-error.js`);
- medir el CLS;
- guardar una decisión de herramienta: eran datos existentes, así que solo probé el formulario sin llegar a escribir.

## 2. Heurísticas

| # | Heurística | Nota | Qué la sube un punto |
|---|---|---|---|
| H1 | Visibilidad del estado del sistema | 2 | U1 (`loading.tsx`) y U4 (aviso tras redirigir). Después, U5 |
| H2 | Relación con el mundo real | 3 | U2 y U3 (páginas en español) y A5 (que no se cuele inglés técnico) |
| H3 | Control y libertad | 2 | A2 (corregir un precio) y U9. Después, A9 |
| H4 | Consistencia y estándares | 3 | A6 (una sola validación) y U8 |
| H5 | Prevención de errores | 2 | A2, A8 y U9 |
| H6 | Reconocer antes que recordar | 3 | A12 (miniaturas) y A10 |
| H7 | Flexibilidad y eficiencia | 3 | A3 (foco al abrir los formularios de alta) |
| H8 | Diseño estético y minimalista | 3 | A10 (la jerarquía de HER-1) y A14 |
| H9 | Reconocer y recuperarse de errores | 2 | A1 (sin red no se pierde nada) y U2 |
| H10 | Ayuda y documentación | 3 | A11 y A18 (vacíos con el siguiente paso) y A8 |

H9 se queda en 2 por la mezcla: la validación de campos es de 4, pero el error de red y el inesperado son de 0 a 1.

## 3. Carga cognitiva (puntos que fallan)

| Pantalla | Fallan | Carga |
|---|---|---|
| Productos `/products` | Pocas opciones («Último precio» tiene 6). Revelación progresiva (en el móvil, tres controles antes del primer producto, que empieza a 505 px) | Moderada |
| Ficha de producto | Ninguno | Baja |
| Capturar producto | Ninguno | Baja |
| Capturas | Memoria (sin miniaturas, hay que recordar qué era «Producto N») | Baja |
| Proyectos `/` | Ninguno (los filtros van plegados) | Baja |
| Proyecto de alimentos | Un solo foco (tres secciones, cada una con su formulario plegado) | Baja |
| Proyecto HER-1 | Jerarquía (lo principal a 1865 px). Bloques (32 filas × 7 columnas sin agrupar). Un solo foco | Moderada |
| Receta | Pocas opciones (selector con 12 productos sin agrupar, y crecerá) | Baja |
| Informe, «Registrar evaluación sensorial» | Pocas opciones (10 por pregunta de agrado, aunque es la escala estándar). Bloques (9 preguntas, 2792 px en el móvil). Revelación progresiva (los dos «Otro atributo» siempre a la vista) | Moderada |
| Comparar | Ninguno con 5 experimentos | Baja |
| Evaluación de herramienta | Jerarquía («Decisión» tres veces). Una decisión cada vez (se decide antes de leer las comprobaciones) | Moderada |

## 4. Hallazgos

| ID | Tarea y ruta | Heurística; WCAG | Qué ve o sufre la persona | Gr. | Dónde | Implementación estándar (fuente) |
|---|---|---|---|---|---|---|
| A1 | 2 y 1: `/products/capture`, `/products/[id]` | H9, H1; SC 3.3.3 | Sin conexión, «Guardar captura» o «Añadir precio» tumban la página. Se ve la de Next, en inglés («This page couldn't load… Reload / Back»), y se pierden las fotos, el nombre, la nota y el precio escrito. En la tienda es el caso normal | 4 | `src/core/products/capture-form.tsx:107-115` (sin `catch`; `startCapture` lanza en :135); `src/shared/ui/form.tsx:65-70` | La guía de Next (`node_modules/next/dist/docs/app/guides/offline-support.md:314-316`): «your form has to catch the rejection», o `experimental.useOffline`, que deja la acción pendiente y la repite al volver la red. Más el aviso de `useOffline` y `error.tsx` (matriz, filas 6, 7 y 13) |
| A2 | 1: `/products/[id]#anadir-precio` | H3, H5; SC 3.3.4 | Un precio mal tecleado (1300 en vez de 130) queda para siempre: no se edita ni se borra, y entra en el coste de recetas y experimentos. No hay aviso antes. La ayuda dice que no se edita, no que no se puede deshacer. La base sí permite borrar: la regla solo vive en la app | 3 | `src/core/products/actions.ts:74`; `supabase/migrations/20261127015450_research_core.sql:253` | SC 3.3.4: lo que no se puede deshacer se revisa, se confirma o se puede revertir. NN/g H5: avisar si el precio se aleja mucho del último, o anular con motivo (ver «Para decidir») |
| A3 | 1 y 3: `/products?nuevo=1`, `/?nuevo=1` | H7; SC 2.4.3 | «Nuevo producto» baja hasta el formulario, pero el foco se queda arriba: el siguiente Tab vuelve al buscador (lo comprobé). Con teclado hay que recorrer la lista entera | 2 | `src/app/(app)/products/page.tsx:68-73`; `src/app/(app)/page.tsx:79` | Llevar el foco al primer campo o al `summary` al llegar (SC 2.4.3; patrón de *skip link*, que la app ya usa en `layout.tsx:16`) |
| A4 | 3, 4 y 7: `/products/abc`, `/…/formulations/abc`, `/…/experiments/abc`, pestaña vieja | H9, H4 | Un id mal formado da «A server error occurred… ERROR 2578524700», sin la barra de la app. En `/projects/abc` sale un 404. Con una pestaña vieja o al volver atrás tras borrar, la página borrada se ve entera; al guardar en ella, la sustituye el 404 en inglés y se pierde lo escrito | 2 | `src/app/(app)/products/[productId]/page.tsx:57-60` (sin validar el id, a diferencia de `…/projects/[projectId]/page.tsx:46`) | Validar el id y `notFound()` en todas, y `not-found.tsx` con «Esto ya no existe» y la vuelta al nivel superior (matriz, fila 8) |
| A5 | 1 y 3: borrar un producto en uso, ingrediente repetido | H9, H5; SC 3.3.3 | «No se puede borrar: otros registros dependen de este.» llega después de confirmar el borrado, y no dice cuáles. «Ya existe un registro con esos datos.» no dice que el producto ya está en la receta. Lo no previsto muestra `error.message` en inglés | 2 | `src/shared/forms.ts:66-72,105`; `src/core/products/capture-actions.ts:76,88`; `…/products/[productId]/page.tsx:263-269` | Decir antes la regla con la acción válida («Está en 1 receta: UX1 v1. Quítalo antes»), como pide DESIGN.md en «Do's and Don'ts». Un mensaje propio por caso (GOV.UK, *error message*) |
| A6 | 1, 3 y 6: todo campo `required` | H4, H9; SC 3.3.1 | Un obligatorio vacío muestra la burbuja del navegador («Please fill out this field», en su idioma), de una en una y efímera. Lo demás sale junto al campo, con el estilo de la app. `min="0"` deja pasar un 0 que luego rechaza el servidor. Solo la captura marca «(opcional)» | 2 | `src/core/products/product-fields.tsx:25,51` y los demás `required` | GOV.UK (*validation*): `novalidate` y validar en el servidor, con su resumen de errores. Marcar lo opcional («(opcional)») |
| A7 | 3: sección Experimentos de un proyecto sin recetas | H5, H10 | Se ofrece «Nuevo experimento» con la lista «Receta» vacía, y al enviar sale «Please select an item in the list» | 2 | `src/modules/food/experiments/experiments-section.tsx:95-109` | Sin recetas, en lugar del formulario: «Crea antes una receta», con el enlace a `#recetas` (NN/g H5) |
| A8 | 4: alta de experimento | H5, H10 | Dar de alta un experimento «Realizado» congela la receta, y el formulario de alta no lo dice (el de edición sí, en `page.tsx:228-230`) | 2 | `src/modules/food/experiments/experiment-fields.tsx:86-96` | La misma ayuda junto a «Estado» en el alta |
| A9 | 3 y 1 | H3 | Un proyecto no se puede borrar: uno con el tipo equivocado queda para siempre y gasta su clave. Un proveedor mal escrito («UX tienda») queda como sugerencia en todos los formularios | 2 | Sin acción en `src/core/projects/actions.ts`; sin pantalla de proveedores | Ver «Para decidir» |
| A10 | 6: `/projects/<HER-1>` | H6, H8 | La tabla de 32 evaluaciones empieza a 1865 px, bajo cinco conclusiones largas, sin buscador ni filtro «Sin decidir», que es la tarea | 2 | `src/app/(app)/projects/[projectId]/page.tsx:99-111`; `src/modules/tools/evaluations-section.tsx:40-131` | Lo principal del módulo primero, o plegar las conclusiones. Un filtro por decisión, como el de Capturas |
| A11 | 3 y 4 | H10, H6 | El alta de experimento pide «Hipótesis que pone a prueba», pero desde la app no se puede crear ninguna, y el vacío «Aún no hay hipótesis ni conclusiones.» no dice cómo se añaden | 2 | `src/core/findings/evidence-section.tsx:46-48` | Decirlo en el vacío, o construirlo (`implementation-plan.md:39`, ver «Para decidir») |
| A12 | 2: `/products/captures` | H6 | Sin miniaturas: semanas después, «Producto N» con fecha y proveedor no dice qué foto era. Ya figura como pendiente en `docs/product-capture.md:184` | 2 | `src/app/(app)/products/captures/page.tsx:91-105` | El diseño de `product-capture.md:244` |
| A13 | 3: receta (también producto y proyecto) | H8; SC 1.4.10 | Un nombre largo sin espacios desborda el `h1` en el móvil, y la página pasa a medir 1725 px de ancho | 1 | `src/app/(app)/projects/[projectId]/formulations/[formulationId]/page.tsx:89`; `…/products/[productId]/page.tsx:82` | `wrap-anywhere`, como el `h1` de la evaluación (`evaluations/[evaluationId]/page.tsx:99`) |
| A14 | 6: evaluación | H8, H2 | «Decisión» sale tres veces seguidas (cifra, título y etiqueta), y el formulario va antes de las comprobaciones en las que se basa | 1 | `src/app/(app)/projects/[projectId]/evaluations/[evaluationId]/page.tsx:150-164,234-284` | Quitar una de las tres. El orden, ver «Para decidir» |
| A15 | 4: informe | H2, H10 | Con un precio de hoy y un experimento de ayer, el informe dice «falta 1 precio», sin aclarar que hay uno posterior | 1 | `src/app/(app)/projects/[projectId]/experiments/[experimentId]/page.tsx:168` | «falta 1 precio a esa fecha (el primero es del 07/12/2026)» |
| A16 | 4: informe | H2 | «1 notas registradas» | 1 | mismo archivo, :179 | Concordar el número |
| A17 | 1: formulario de producto | H4 | La unidad se llama «unidad»; el glosario y DESIGN.md dicen «ud.» | 1 | `src/core/products/schema.ts:11` | `docs/glossary.md`, fila «Unidad» |
| A18 | 3: Recetas, Experimentos e Ingredientes vacíos | H10 | «Aún no hay recetas.» no dice el siguiente paso (Productos y Proyectos sí). Ingredientes vacío pinta solo la cabecera | 1 | `src/modules/food/formulations/formulations-section.tsx:59-60`; `…/formulations/[formulationId]/page.tsx:132` | Matriz, fila 9 |
| A19 | Proyectos y Productos | H4 | En Proyectos se busca con «Buscar» y los filtros esperan al botón, con un GET que recarga la página. En Productos se aplican al elegir | 1 | `src/app/(app)/page.tsx:84-140` | El mismo `FilterForm` con `next/form` |
| A20 | 1 y 2: `/products` en el móvil | H7 (persona En la tienda) | «Capturar con fotos» y «Nuevo producto» van arriba del todo, y el nombre del producto queda fuera de la vista al llegar a «Añadir precio» | 1 | `src/app/(app)/products/page.tsx:59-75,192` | «Añadir precio a {producto}» como título del formulario |
| A21 | 4: escalas en el móvil | H7; DESIGN.md «Layout» | Cada opción de la escala mide 36 px de alto (`min-h-9`), menos de los 44 px de DESIGN.md | 1 | `src/shared/ui/form.tsx:231` | `min-h-11` |

## 5. Lo que funciona (para no perderlo al cambiar)

- **Validación del servidor:** el error sale junto al campo, el foco va al primero y lo escrito se conserva. Lo vi con «Debe ser mayor que 0» y con «Un experimento realizado o fallido necesita fecha.».
- **`SubmitButton`:** dice «…», anuncia `aria-busy` y `aria-disabled` y sigue enfocable. El doble clic no duplicó el precio. Mi sospecha inicial sobre `useFormStatus` no se confirmó: el estado pendiente funciona.
- **Registrar varios seguidos:**
  - en el precio, se vacía solo el importe y se quedan el proveedor y la fecha;
  - la evaluación se vacía, queda abierta y propone otra vez el evaluador;
  - con teclado son 13 Tabs (uno por escala), con flechas y Enter, y el foco se ve con 2 px.
- **Captura:**
  - el botón queda abajo, al alcance del pulgar;
  - «Guardado como X» se lleva el foco;
  - «Capturar otro» empieza de nuevo;
  - el botón espera, enfocable, con la razón («Falta una foto»).
- **Reglas de la base:**
  - el tamaño bloqueado se explica;
  - la receta congelada ofrece «Crear versión nueva»;
  - el informe dice dónde registrar cada cosa y lista sus limitaciones.
- **Comparador:** escalas explicadas, tabla gemela, marca «Cambia», nada de «mejor» con n = 1, URL que se puede guardar, y funciona con teclado y en el móvil.
- **Búsqueda de productos:** ignora los acentos y anuncia el recuento con `role="status"`.
- **Navegación:** migas de pan y enlace activo, enlace «Saltar al contenido» y reflujo a 320 px sin desplazamiento horizontal (salvo A13).

## 6. Seguimiento de la auditoría anterior

| U | Estado | Gr. NN/g | Lo que vi |
|---|---|---|---|
| U1 | sigue | 3 | Con 3 s de retraso, durante 3 s no cambia nada, ni siquiera la URL |
| U2 | sigue | 3 | «This page couldn't load» sin conexión (A1) y con ids mal formados (A4) |
| U3 | sigue | 2 | «404 This page could not be found.», también tras actuar en una pestaña vieja |
| U4 | sigue | 2 | Crear producto, proyecto, receta y experimento, y borrar experimento, receta y producto: ningún aviso y foco en `<body>`. Al borrar un experimento se llega arriba de la página, no a `#experimentos` |
| U5 | sigue | 2 | Durante 3 s se ven «12 productos» y las 12 filas, sin señal |
| U6 | sigue | 2 | El mismo «Guardado.», fuera de la vista en escritorio. Tras «Quitar», el que queda es el de la acción anterior (el del borrado se va con su fila) |
| U7 | sigue | 1 | Solo «…» («Añadir precio…», «Guardar captura…») |
| U8 | sigue | 1 | `confirm` nativo. El texto de la pregunta es bueno |
| U9 | sigue | 2 | Escribí una conclusión, salí por las migas y volví: perdida, sin aviso |
| U10 | sigue (verificado) | 2 | Tras «Quitar», foco en `BODY`. En Edge el siguiente Tab cae cerca, pero un lector de pantalla pierde el sitio |
| U11 | sigue | 2 | Unos 10 s con solo «Guardar captura…», y la ayuda en futuro («Se subirán 57 KB») |
| U12 | sigue, y es peor | 4 | Ver A1: no es solo que falte el aviso, se pierde lo hecho |

## 7. Para decidir

1. **Corregir un precio (A2):** anular con motivo, borrar, o solo avisar si se aleja del último. Choca con un principio de CLAUDE.md, «una regla vive en la base»: hoy la base deja borrar precios y solo la app lo impide.
2. **Sin red (A1):** atrapar el error y mostrarlo junto al formulario, o activar `experimental.useOffline`, que espera y reintenta sola, más un aviso de «Esperando conexión».
3. **Cómo se confirma un éxito (decisión 6):** casi todos los éxitos de la app redirigen (crear y borrar), y ahí encaja el aviso en la página de GOV.UK. Los que no redirigen (precio, notas, evaluación) piden algo visible junto a su botón.
4. **Validación nativa o propia (A6):** GOV.UK la apaga. DESIGN.md no dice nada.
5. **Borrar proyectos y proveedores (A9):** ¿archivar basta? ¿Cómo se corrige un proveedor mal escrito?
6. **Hipótesis (A11):** crearlas desde la app o explicar que se cargan por script.
7. **Evaluación de herramienta:** ¿la decisión va antes o después de las comprobaciones (A14)? ¿Se guarda un motivo cuando la decisión no coincide con la recomendación? Hoy no hay dónde escribirlo.
8. **Cata a ciegas:** el formulario de evaluación va después de la tabla «Notas por evaluador», con las notas y comentarios de los demás (`src/app/(app)/projects/[projectId]/experiments/[experimentId]/page.tsx:191-210`). Si el móvil pasa de mano en mano, quien prueba después ve lo que puntuaron los anteriores.
9. **Escala de agrado:** va de 9 a 1, lo mejor primero, así que con las flechas, «abajo» es «peor». Es coherente, pero conviene confirmarlo.

## 8. Sobre la rúbrica

**Lo que me faltó para juzgar:**
- **R1. Perder trabajo como criterio de gravedad.** La escala de NN/g no lo nombra; propongo que perder fotos o texto escrito sea un 3 o un 4 por regla. Sin eso, A1 dependía de mi criterio.
- **R2. Un estado «Guardar algo que no se puede deshacer»** (un precio, marcar «Realizado» que congela), con SC 3.3.4. Está en los estándares de `ux-audit.md`, pero no en la tabla de estados.
- **R3. Un estado «Página vieja»** (volver atrás tras borrar, dos pestañas). Los casos límite lo nombran, pero no dicen qué debe ver la persona.
- **R4. En «No encontrado»,** añadir «también con una URL mal copiada (id mal formado)».
- **R5. El foco tras abrir un formulario desde un enlace o ancla,** no solo tras borrar.
- **R6. Una persona «Quien prueba»:** familia y amigos que reciben el móvil para puntuar. Está en `vision.md`, pero no en la rúbrica; sin ella no salía el sesgo del punto 8.
- **R7. Cómo puntuar una heurística desigual** (validación de 4 y error de red de 0): ¿la media o el peor caso? Usé lo habitual, rebajado por lo grave.
- **R8. Dos casos límite más:** un `select` con muchas opciones, y fechas que cambian un cálculo (precio posterior al experimento).
- **R9. Cómo medir el CLS.** La rúbrica lo pide, pero no dice cómo; con la CLI haría falta un `PerformanceObserver` de `layout-shift` en `run-code`.
- **Para la definición del agente (no de la rúbrica):** la sesión de la CLI murió dos veces con `run-code` que manejaba diálogos (`page.once('dialog')`) o recargaba. Con comandos sueltos y `dialog-accept` no pasó.

**Lo que sobró o no aplicó:**
- «Espera larga» solo aplica a la captura.
- Acentos, ñ y emoji pasaron sin problemas: rinden poco, aunque son baratos.
- H10 y el estado «Lista vacía» se solapan.

## Datos creados

- **Borrado:**
  - el producto «UX UX prueba ñandú 🍫 250.5 g», con sus 2 precios;
  - la captura «UX captura» (la de sin conexión nunca llegó a crearse);
  - la receta UX1 v1, con sus ingredientes;
  - los dos experimentos, con sus evaluaciones.
- **No se pudo borrar desde la app:** el proyecto ALI-2 «UX prueba proyecto» (no hay acción para borrar proyectos) y el proveedor «UX tienda» (lo creó `add_product_price` y no hay pantalla de proveedores).
- **Sin comprobar:** que las fotos de «UX captura» salieran del bucket `product-captures`.
- **Nada existente cambió:** la evaluación de `microsoft/playwright-mcp` sigue «Sin decidir», y la conclusión que escribí en ALI-1 no se guardó.

**Nota del líder:** después de la auditoría, el proyecto ALI-2 y el proveedor «UX tienda» se borraron por SQL en la base local, comprobando antes su id y su nombre y que ningún precio usara el proveedor. La clave ALI-2 vuelve a estar libre, porque se calcula como la mayor más uno. En el bucket no quedó ninguna carpeta sin su captura.
