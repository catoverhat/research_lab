# Prueba de reglas de UX: resultados

Prueba del [plan](tools-project-plan.md) («Prueba de plataformas»), hecha el 09/12/2026.

**Decidido por el usuario el 09/12/2026 (paso 5):**
- `clarify`, `distill`, `layout` y `typeset` (sin el mínimo de 16 px) entran en `ui-ux-reviewer`, resumidos en «Estructura, textos y tipografía», con su atribución en `.claude/skills/NOTICE.md`.
- `adapt`, `shape` y `polish` no entran.
- Registrado en HER-1 (local) con `research/tools/2026-12-09_impeccable-reviewer-criteria.sql`: la tercera evaluación de Impeccable, comparada con la del 07/12, y su hallazgo. También en el proyecto alojado desde el 09/12/2026, con la aprobación del usuario.

La columna «Aceptas» queda para marcar hallazgo por hallazgo, si se quiere.

## Cómo se hizo

- **Pantallas:** el proyecto de Herramientas y dos detalles de evaluación (una reevaluación de lintwise 3.1.0 y color-picker-x, sin comprobaciones), con los datos inventados de la cuenta local `mock@research-lab.test` (HER-1).
- **Capturas:** 24 tramos, en modo claro, en escritorio (1280 px) y en móvil (390 px), tomados con `playwright-cli` contra `pnpm dev`.
- **Pasadas:** tres veces `ui-ux-reviewer` con el mismo encargo:
  - **Base:** su lista de siempre, sin pistas.
  - **Alta:** la lista más `shape`, `adapt`, `distill` y `layout`.
  - **Media:** la lista más `clarify`, `typeset` y `polish`.
- **Referencias:** de Impeccable, en el commit `d94baf8`, leídas como criterios. No se instaló ni se ejecutó nada suyo.
- **Origen de cada hallazgo:** las pasadas con referencias marcaron si salía de su lista o de una referencia, pero esa marca no es fiable: en «Alta» se atribuyen a `adapt` hallazgos que la base ya encontró sola. En la tabla, todo lo que encontró la base cuenta como de la lista.
- **Comprobación:** cada hallazgo se comprobó contra el código, el glosario y DESIGN.md. ✓ real; ~ en parte o cuestión de gusto; ✗ falso.

## Coste

| Pasada | Tokens | Tiempo | Llamadas | Capturas abiertas | Hallazgos | Falsos |
|---|---|---|---|---|---|---|
| Base | 82 789 | 75 s | 39 | 17 de 24 | 15 | 1 |
| Alta | 98 355 (+19 %) | 97 s | 36 | unas 18 (su recuento no cuadra) | 19 | 2 |
| Media | 112 711 (+36 %) | 117 s | 41 | 24 de 24 | 30 | 0 (y descartó el falso de las otras dos) |

## Hallazgos

Base, Alta y Media: ✓ si esa pasada lo encontró. «Origen»: lo que llevó a encontrarlo cuando la base no lo vio.

### Proyecto de Herramientas

| # | Hallazgo | Base | Alta | Media | Origen | Comprobado | Aceptas |
|---|---|---|---|---|---|---|---|
| 1 | «(ver evaluación de lintwise)» no dice cuál de las 5 abre | ✓ | ✓ | | lista | ✓ | |
| 2 | «Conclusiones» en el proyecto y «Hallazgos» en la evaluación; el glosario reserva «Conclusión» para los experimentos | ✓ | ✓ | | lista | ✓ | |
| 3 | «Conclusiones: confirmado (5)» no concuerda en género ni número | | | ✓ | clarify | ✓ | |
| 4 | Los estados vacíos (evaluaciones, inventario) no dicen cómo se añade algo | ✓ | ✓ | ✓ | lista | ✓ | |
| 5 | Sin hallazgos, el texto dice «se añaden desde el informe de un experimento», que en Herramientas no existe | | | ✓ | clarify | ✓ | |
| 6 | El aviso de borrado habla de «recetas» en un proyecto de Herramientas | | ✓ | ✓ | lista (la base no lo vio) | ✓ | |
| 7 | La lista de evaluaciones no tiene límite ni filtro (unas 9 pantallas en el móvil). Alta propone una fila por herramienta, con las anteriores plegadas (es P3) | ✓ | ✓ | ✓ | lista; la fila por herramienta, adapt y distill | ✓ | |
| 8 | Las evaluaciones, lo principal del proyecto, van detrás de «Hipótesis y conclusiones» (es P1) | | ✓ | ✓ | layout, polish | ✓ | |
| 9 | El inventario es global y va dentro del proyecto (es P4). La base propone cambiar el título; Alta, plegarlo o darle una página | ✓ | ✓ | | lista; plegar, distill | ✓ | |
| 10 | Una evaluación cancelada o planificada muestra «0 · 0 a favor…» y «0 de 8» en naranja, en vez de «—» | | ✓ | ✓ | lista (la base no lo vio) | ✓ | |
| 11 | «7 de 8» va en naranja en casi todas las filas, así que el color ya no avisa; además falta la unidad («criterios»). Alta lo cita como SC 1.4.1, pero el número ya lo dice: eso es falso | | ~ | ✓ | polish | ✓ (Media), ✗ (WCAG de Alta) | |
| 12 | «Sin decidir» es texto plano en la tabla e insignia en la evaluación; «Realizada» se repite en cada tarjeta | | ✓ | ✓ | distill, polish | ✓ | |
| 13 | «tienda-web» se parte en dos líneas en la columna Ámbito del escritorio | | | ✓ | lista (la base no lo vio) | ✓ | |
| 14 | En el móvil, el enlace del título de la tarjeta mide unos 18 px de alto; el diseño pide 44 | | | ✓ | polish | ~ (no medido) | |
| 15 | Las hipótesis y conclusiones ocupan solo la mitad izquierda en escritorio. Media pide además subirlas a 16 px, pero DESIGN.md tiene `body-sm` de 12 px y manda DESIGN.md | ✓ | | ✓ | lista; los 16 px, typeset | ~ | |
| 16 | «Borrar» (rojo, grande) pesa más que «Editar» en cada hipótesis | | | ✓ | polish | ~ (es `DeleteButton`, la norma) | |
| 17 | La sección no dice cuántas evaluaciones hay; el texto del orden se pierde a la derecha | | | ✓ | clarify | ~ | |

### Detalle de evaluación

| # | Hallazgo | Base | Alta | Media | Origen | Comprobado | Aceptas |
|---|---|---|---|---|---|---|---|
| 18 | «8 de 8 · Completa» cuenta como cubiertos criterios que solo tienen «Sin determinar» | ✓ | ✓ | ✓ | lista | ✓ | |
| 19 | Sin comprobaciones, se muestran recomendación y decisión sin avisar de que no tienen base | ✓ | ✓ | ✓ | lista | ✓ (el `?? 0` que citan no importa: la vista nunca da null) | |
| 20 | En el móvil, las 4 fichas del resumen van en una columna (`sm:grid-cols-2`), aunque el comentario de `StatTile` dice que van de dos en dos | ✓ | ✓ | | lista | ✓ | |
| 21 | La decisión va antes que las comprobaciones, que son la evidencia | ✓ | ✓ | | lista | ✓ | |
| 22 | La decisión sale tres veces: la ficha, la insignia de la sección y el formulario | ✓ | ✓ | ✓ | lista | ✓ | |
| 23 | El campo de fecha muestra el formato de EE. UU. | ✓ | ✓ | | — | ✗ (es el idioma del navegador de las capturas; Media lo vio) | |
| 24 | «Otro · Licencia: …»: al tipo le falta su etiqueta («Tipo:») | ✓ | | ✓ | lista | ✓ | |
| 25 | «Imprimir» ocupa una fila entera en el móvil | ✓ | ✓ | | lista | ✓ | |
| 26 | La reevaluación solo enlaza a la anterior: no compara nada, y la anterior no enlaza a la nueva | ✓ | ✓ | ✓ | lista; el enlace a la nueva, shape y clarify | ✓ | |
| 27 | «Limitaciones» (lo que no se probó) queda enterrada en la ficha | | ✓ | | layout | ~ | |
| 28 | La evaluación sin comprobaciones muestra 8 tarjetas «Sin comprobar» y varios «—»; bastaría una línea | | ✓ | ✓ | distill, clarify | ✓ | |
| 29 | La fecha de la decisión es obligatoria, pero la ayuda dice que solo se guarda con una decisión | | | ✓ | clarify | ✓ | |
| 30 | «Repositorio» enlaza a la web de la herramienta, pero en el glosario «Repositorio» es un repo del usuario | | | ✓ | clarify y glosario | ✓ | |
| 31 | El título es solo el nombre: la revisión y la fecha, que distinguen una reevaluación, están más abajo | | | ✓ | clarify | ✓ | |
| 32 | «Fecha» a secas, y más abajo «Fecha de la decisión» | | | ✓ | clarify | ✓ | |
| 33 | La base de cada comprobación («Declarado», «Observado») va suelta en 12 px y sin etiqueta: lo no comprobado parece igual que lo observado | | | ✓ | lista y clarify | ✓ | |
| 34 | La pregunta tiene `aria-label` pero no una etiqueta visible | | | ✓ | lista | ~ (no incumple WCAG) | |
| 35 | El detalle de las fichas va en 12 px | | | ✓ | typeset | ✗ (choca con DESIGN.md) | No: sin el suelo de 16 px |
| 36 | Los hallazgos, que son la conclusión, van al final, tras 8 tarjetas | | | ✓ | polish | ~ | |

## Segunda ronda: ALI-1

Pedida por el usuario para no descartar `typeset`, `adapt` y `shape` sin probarlas en pantallas donde podrían aportar.

- **Pantallas:** cuatro de ALI-1, con los datos reales de la copia local:
  - la página del proyecto;
  - la receta F14 v1, que está congelada;
  - el informe del experimento F14, realizado y sin evaluaciones;
  - el comparador con los cinco experimentos.
- **Límite de los datos:** ningún experimento tiene evaluaciones sensoriales, así que las gráficas salieron vacías. No se inventaron datos para llenarlas, por las reglas de datos.
- **Capturas y encargo:** 24 tramos y el mismo encargo que en la primera ronda. Las tres pasadas abrieron las 24 capturas, así que aquí no hay diferencia de atención.

| Pasada | Tokens | Tiempo | Llamadas | Hallazgos |
|---|---|---|---|---|
| Base | 137 039 | 154 s | 42 | 21 |
| Alta | 150 919 (+10 %) | 139 s | 52 | 28 |
| Media | 165 973 (+21 %) | 202 s | 62 | 27 |

Mismas columnas que antes, más «Aplicado» (los cambios del 09/12, para que el usuario los pruebe). Cada hallazgo aplicado se comprobó en el código al aplicarlo.

| # | Pantalla | Hallazgo | Base | Alta | Media | Origen | Aplicado |
|---|---|---|---|---|---|---|---|
| A1 | Proyecto | La evidencia va antes que Recetas y Experimentos, a 2 o 3 pantallas | ~ | ✓ | ✓ | lista, layout, polish | ✓: las secciones del tipo van primero, en todos los tipos |
| A2 | Proyecto | `max-w-measure` deja media tarjeta vacía | ✓ | ✓ | | lista, layout | No: es la medida de lectura, y Media pide justo lo contrario (A34) |
| A3 | Proyecto | Seis «Borrar» rojos dominan la lista de hipótesis | ✓ | ✓ | | lista, distill | ✓: «Borrar hipótesis» pasa dentro de «Editar» |
| A4 | Proyecto | «Nota global» sin escala, y «—» donde es «Sin evaluar» | ✓ | ✓ | | lista | ✓ |
| A5 | Proyecto | «Ir a Recetas» y las migas no llevan el foco a la sección | ✓ | ✓ | | lista | ✓, con `ArrivalHeading` (sin confirmar, de los cambios de Productos) |
| A6 | Proyecto | Sin `Suspense` por sección | | ✓ | | lista | No: sin fallo visible |
| A7 | Proyecto | Enlace de la tarjeta de unos 24 px; el diseño pide 44 | | ✓ | | adapt | No: cumple WCAG y es de todas las tablas |
| A8 | Proyecto | «Pendiente: 6» no dice qué cuenta | | | ✓ | clarify | No: va bajo el título «Hipótesis» |
| A9 | Proyecto | El `h3` «Hipótesis» repite el `h2` | | | ✓ | clarify | No: el `h3` separa hipótesis de conclusiones |
| A10 | Proyecto | «Conclusiones: preliminar (4)» no concuerda | | | ✓ | clarify | ✓ (igual que el #3) |
| A11 | Proyecto | Texto de usuario a 14 px y la ficha a 16 | | | ✓ | typeset | No: es `body-sm` de DESIGN.md |
| A12 | Proyecto | Los títulos dejan una palabra sola en la última línea | | | ✓ | typeset | ✓: `text-balance` en `h1` a `h3` |
| A13 | Receta | La nutrición no dice si es por ración o por lote, no explica «—» y no tiene estado vacío | ✓ | ✓ | ✓ | lista | ✓ |
| A14 | Receta | En la fila congelada, «250 ml» se parte y «congelada» se sale de la celda | ✓ | ✓ | ✓ | lista | ✓ |
| A15 | Receta | La pestaña dice «Receta» en todas | | ✓ | ✓ | lista (la base no lo vio) | ✓ |
| A16 | Receta | «por ración» repite la cifra con 1 ración | | ✓ | | distill | ✓ |
| A17 | Receta | «Ninguno.» sin siguiente paso | ✓ | ✓ | ✓ | lista | ✓ |
| A18 | Receta | «Crear versión nueva» no dice qué hace | ✓ | | ✓ | lista, clarify | ✓ |
| A19 | Receta | El desplegable de productos no se puede buscar | ✓ | | | lista | No: hace falta un combobox |
| A20 | Receta | La tabla de nutrición ocupa todo el ancho | | | ✓ | typeset | No (~) |
| A21 | Experimento | Los vacíos nombran un panel sin enlazarlo, y los `id` no se usan | ✓ | ✓ | ✓ | lista | ✓: enlazan y abren el panel (`?abrir=`, con `ArrivalDetails`) |
| A22 | Experimento | La acción principal es «Imprimir»; lo que falta es registrar la evaluación | | ✓ | ✓ | shape, distill, polish | ✓: «Registrar evaluación» es la principal mientras no haya ninguna |
| A23 | Experimento | Lo vacío se dice 3 veces y quedan cifras casi vacías | | ✓ | | distill | No (~) |
| A24 | Experimento | En una cata a ciegas, la captura muestra las notas de los demás | | ✓ | | lista | No: lo decide el usuario |
| A25 | Experimento | Sin referencia, cada fila es una tarjeta con «Este experimento» repetido | ✓ | ✓ | ✓ | lista | ✓: una lista simple de nombre y valor |
| A26 | Experimento | «RD$» en monoespaciada abre el punto | | ✓ | | adapt | No (~) |
| A27 | Experimento | 0 evaluadores sale como «—» | | ✓ | ✓ | lista (la base no lo vio) | ✓ |
| A28 | Experimento | «Registrar datos» queda al final sin acceso desde arriba | | ✓ | | layout | En parte, con A22 |
| A29 | Experimento y comparador | La nota del «—» de nutrición contradice la tabla | ✓ | | ✓ | lista | ✓: dice qué pasa y solo sale si hay un «—» |
| A30 | Experimento | Borrar no dice que la receta vuelve a poder cambiar | ✓ | | | lista | ✓ |
| A31 | Experimento | «Otro atributo» no da pista y su ajuste no lo nombra | ✓ | | ✓ | lista, clarify | En parte: una pista; sin agrupar en `fieldset` |
| A32 | Experimento | «Comparar» sin referencia lleva a «Elige al menos dos» | ✓ | | | lista | No (~) |
| A33 | Experimento | «faltan 2 precios» va en gris y pequeño | | | ✓ | typeset | ✓: en color de aviso |
| A34 | Experimento | Las observaciones largas llegan a unos 140 caracteres por línea | | | ✓ | typeset | ✓: `max-w-measure` |
| A35 | Experimento | El veredicto avisa de cambios sin guardar con solo un desplegable | | | ✓ | lista (la base no lo vio) | ✓ |
| A36 | Comparador | En Composición, «—» quiere decir «no lleva» | ✓ | ✓ | ✓ | lista | ✓: «No lleva» |
| A37 | Comparador | No dice que las cantidades son por lote | | ✓ | | lista (la base no lo vio) | ✓ |
| A38 | Comparador | Las columnas no siguen el orden de las casillas | ✓ | ✓ | | lista | No: el orden de la URL es a propósito (el experimento antes que su referencia) |
| A39 | Comparador | Sin evaluaciones, no dice dónde se registran | ✓ | ✓ | ✓ | lista | ✓ |
| A40 | Comparador | 35 filas en el móvil; plegar lo que no cambia | | ✓ | | distill, adapt | No (~, cambio grande) |
| A41 | Comparador | «Comparar» no muestra que trabaja | | ✓ | ✓ | lista | No: ya está `loading.tsx` |
| A42 | Comparador | El título no lleva la clave del proyecto | | ✓ | ✓ | lista (la base no lo vio) | ✓ |
| A43 | Comparador | Las cabeceras dejan «F01 v1 ·» colgado | ✓ | ✓ | ✓ | lista, typeset | ✓: código y fecha en dos líneas |
| A44 | Comparador | Con menos de dos, no enlaza a Experimentos | ✓ | | | lista | ✓ |
| A45 | Comparador | Recorta a 12 sin avisar y no dice cuáles salen en la gráfica | ✓ | | ✓ | lista | ✓ |
| A46 | Comparador | «(n = evaluadores)» es jerga | | | ✓ | clarify | ✓ |

## Lectura de las dos rondas

- **Por referencia:**
  - **`clarify`:** la que más aporta en las dos rondas, con textos reales y baratos de arreglar (#3, #5, #29 a #33, A10, A46).
  - **`distill` y `layout`:** aportan lo de estructura que la base no cuestiona: el orden de la página (#8, A1), una fila por herramienta (#7), plegar lo secundario (#9, #12, #28) y no repetir (A16, A22).
  - **`typeset`:** acertaste en no descartarla. En pantallas de lectura aporta tres arreglos reales que nadie más vio: títulos sin palabras sueltas (A12), la medida de las observaciones (A34) y un total parcial que no se veía (A33). Su suelo de 16 px choca con DESIGN.md (#15, #35, A11).
    - **Decidido por el usuario (09/12/2026):** `typeset` entra sin el suelo de 16 px, y ningún tamaño de texto se exige en la revisión. Los tamaños los fija solo DESIGN.md.
  - **`polish`:** poco y ya cubierto: A22 lo vio también `distill`, y #11 era el más claro.
  - **`adapt`:** en 7 pantallas no encontró nada real que no viera otra pasada. Lo suyo fue de gusto o de todas las tablas (A7, A26, A40, #14).
  - **`shape`:** solo apareció en A22, junto a `distill` y `polish`. Es para cerrar un brief antes de diseñar, no para revisar. Si se quiere probar, que sea al planear el rediseño de P1 a P5, no en una revisión.
- **Variación:** en ALI-1 las pasadas con referencias encontraron 7 hallazgos marcados «lista» que la base no vio (A6, A15, A27, A35, A37, A41, A42), con las mismas 24 capturas. Las referencias también parecen hacer más minuciosa la revisión en general, con un 10 % a 21 % más de tokens. Sigue siendo una ejecución por pasada.
- **Propuesta (aceptada el 09/12/2026, ver arriba):**
  - entran `clarify`, `distill`, `layout` y `typeset` (sin el suelo de 16 px, ya decidido), como criterios resumidos en `ui-ux-reviewer`, no como archivos enteros;
  - quedan fuera `adapt` y `polish` (nada propio en las dos rondas) y `shape` en la revisión (es de diseño previo).

## Cambios aplicados (09/12/2026, sin confirmar)

Para que el usuario los pruebe en `pnpm dev`:
- **Herramientas:** todos los hallazgos reales de la primera ronda, salvo #14 (el tamaño del enlace, que es de todas las tablas), #15 (la medida es a propósito), #23 (falso) y #35 (choca con DESIGN.md). #16 queda resuelto con A3.
- **ALI-1:** los marcados ✓ en la tabla de arriba.
- **Además:**
  - se arregló un fallo que no vio ninguna pasada: el enlace a la evaluación anterior usaba el proyecto actual y daba «no encontrado» cuando la anterior está en otro proyecto (chartlet 1.2, en el HER-2 de la cuenta de prueba);
  - hay un enlace de vuelta a las evaluaciones que reevaluaron esta;
  - P1, P3 y P4 del plan quedan tomados en parte: el orden de la página, una fila por herramienta con las anteriores plegadas, y el inventario plegado. D2 a D5 siguen abiertas: no hay página por herramienta, filtros ni regla en la base.
