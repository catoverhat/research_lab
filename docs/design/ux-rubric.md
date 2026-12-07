# Rúbrica de UX

Contra esto revisan la usabilidad `ux-auditor` (entera) y `ui-ux-reviewer` (la sección «Estados»). El plan y la auditoría que la originaron están en [ux-audit.md](ux-audit.md).

> Adaptada de [Impeccable](https://github.com/pbakaus/impeccable/tree/d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8/skill/reference) (pbakaus/impeccable, commit `d94baf8`, [Apache-2.0](https://github.com/pbakaus/impeccable/blob/d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8/LICENSE)): `critique-rubric.md` y `harden.md`. **Cambios:** traducida; la gravedad es la escala de 0 a 4 de NN/g, no la P0–P3 de Impeccable; sin su veredicto de dirección visual (aquí la fija [DESIGN.md](DESIGN.md)); personas adaptadas a quien usa Research Lab; los estados, unidos a la matriz de `ux-audit.md`; fuera lo que no aplica a una app solo en español (traducciones largas, escritura de derecha a izquierda, CJK, calendarios). **Añadido tras la primera auditoría** (07/12/2026, propuestas R1 a R8 de [audits/2026-12-07_ux-auditor.md](audits/2026-12-07_ux-auditor.md)): perder trabajo como gravedad mínima, cómo puntuar una heurística desigual, la persona «Quien prueba», tres estados y dos casos límite. Registro en HER-1: `research/tools/2026-12-07_impeccable-ux-rubric.sql`.

## Cómo se puntúa

**Gravedad de cada problema** ([NN/g](https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/)):

| Nota | Significa | Qué se hace |
|---|---|---|
| 0 | No es un problema de usabilidad | Nada |
| 1 | Cosmético | Se arregla si sobra tiempo |
| 2 | Menor | Prioridad baja |
| 3 | Mayor | Prioridad alta |
| 4 | Catástrofe | Se arregla antes de publicar |

**Perder trabajo** (fotos, texto escrito, datos que la persona creía guardados) es gravedad 3 como mínimo, y 4 si pasa en una tarea principal o en un uso normal (sin red en la tienda).

**Nota de cada heurística**, de 0 a 4, con los criterios de abajo. Un 4 es excelente de verdad, no «suficiente». Si una heurística no aplica a lo revisado, `n/a`, nunca una nota forzada. Junto a cada nota por debajo de 4 van los hallazgos cuyo arreglo la subiría un punto.

Si una heurística va muy distinta según la parte de la app (la validación de campos excelente y el error de red sin nada), la nota es la del peor caso que afecta a una tarea principal, y se dice la diferencia: «2: validación 4, error de red 0».

## Las 10 heurísticas

Nombres de [NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/), donde se pueden citar dando el crédito a Jakob Nielsen.

### H1. Visibilidad del estado del sistema

La persona sabe en todo momento qué está pasando, con una respuesta adecuada y a tiempo.

Mirar: indicador mientras algo carga o se envía; confirmación de guardar, enviar y borrar, también tras cambiar de página; dónde está (migas, enlace activo); validación junto al campo.

| Nota | Criterio |
|---|---|
| 0 | Nada responde; la persona adivina qué pasó |
| 1 | Casi ninguna acción da respuesta visible |
| 2 | Algunos estados se ven; faltan otros importantes |
| 3 | Casi todo responde con claridad; huecos menores |
| 4 | Cada acción se confirma y el progreso siempre se ve |

### H2. Relación entre el sistema y el mundo real

Habla el idioma de la persona, con el orden y las convenciones que ya conoce.

Mirar: los términos de [glossary.md](../glossary.md) y ningún otro; orden lógico de la información; iconos reconocibles; unidades y monedas como en la etiqueta o el ticket.

| Nota | Criterio |
|---|---|
| 0 | Jerga técnica ajena a la persona |
| 1 | Casi todo confunde; hace falta saber del sistema |
| 2 | Mezcla: lenguaje claro con jerga que se cuela |
| 3 | Casi siempre natural; algún término pide contexto |
| 4 | Habla el idioma de la persona en todo momento |

### H3. Control y libertad

Una salida clara de lo que no se quería, sin diálogos largos.

Mirar: cancelar en formularios y diálogos; volver al nivel superior; limpiar búsqueda y filtros; deshacer o, al menos, confirmar antes de lo irreversible; salir de un proceso largo sin perder lo hecho.

| Nota | Criterio |
|---|---|
| 0 | La persona queda atrapada; solo sale recargando |
| 1 | Salidas difíciles de encontrar |
| 2 | Los flujos principales tienen salida; los bordes, no |
| 3 | Se puede salir y deshacer casi todo |
| 4 | Cancelar, volver y deshacer en todas partes |

### H4. Consistencia y estándares

Lo mismo se llama, se ve y se comporta igual en toda la app, y sigue las convenciones de la plataforma.

Mirar: los mismos términos; las mismas acciones con el mismo resultado; los componentes compartidos (`Table`, `Field`, `DeleteButton`, `Breadcrumb`) en vez de variantes sueltas; convenciones del navegador (enlaces que se abren en otra pestaña, el botón «atrás»).

| Nota | Criterio |
|---|---|
| 0 | Parecen varias apps cosidas |
| 1 | Muchas cosas parecidas se ven o se comportan distinto |
| 2 | Los flujos principales coinciden; los detalles no |
| 3 | Casi todo coincide; nada confunde |
| 4 | Un sistema coherente y predecible |

### H5. Prevención de errores

Mejor que un buen mensaje de error es un diseño que evita el error.

Mirar: confirmación antes de borrar o sobrescribir; controles que impiden lo inválido (`type`, `min`, `step`, listas); valores por defecto que ahorran errores; aviso al salir con cambios sin guardar; las reglas de la base que hacen imposible lo ilegal, explicadas antes de chocar con ellas.

| Nota | Criterio |
|---|---|
| 0 | Equivocarse es fácil y nada lo impide |
| 1 | Pocas protecciones |
| 2 | Se evitan los errores comunes; los raros se cuelan |
| 3 | Casi todos los caminos de error están cerrados |
| 4 | Equivocarse es casi imposible |

### H6. Reconocer antes que recordar

Lo necesario está a la vista o a mano; nada obliga a recordar de una pantalla a otra.

Mirar: opciones visibles, no escondidas; ayudas junto al campo; sugerencias (último proveedor, `datalist`); iconos con texto; los datos que hacen falta para decidir, en la misma pantalla.

| Nota | Criterio |
|---|---|
| 0 | Hay que memorizar caminos y datos |
| 1 | Mucho escondido, pocas pistas |
| 2 | Lo principal se ve; lo secundario, no |
| 3 | Casi todo se encuentra; poca memoria |
| 4 | Nunca hay que recordar nada |

### H7. Flexibilidad y eficiencia

Atajos que aceleran el uso repetido sin estorbar al resto.

Mirar: todo con teclado (Enter envía, el foco empieza donde se escribe); registrar varios seguidos sin volver a empezar (precios, evaluaciones); valores que se recuerdan; acciones en lote donde lo natural es hacer muchas.

| Nota | Criterio |
|---|---|
| 0 | Un solo camino rígido |
| 1 | Casi ninguna alternativa |
| 2 | Algunos atajos; teclado básico |
| 3 | Buenos atajos y teclado completo |
| 4 | Varios caminos y acelera de verdad el trabajo repetido |

### H8. Diseño estético y minimalista

Nada irrelevante o raro de necesitar compite con lo importante.

Mirar: solo lo necesario en cada paso; una jerarquía que lleva la vista; color y énfasis con propósito (los de DESIGN.md); nada decorativo que distraiga.

| Nota | Criterio |
|---|---|
| 0 | Todo compite por la atención |
| 1 | Mucho ruido; cuesta encontrar lo que importa |
| 2 | Lo principal claro; los bordes, ruidosos |
| 3 | Limpio, con algo de ruido menor |
| 4 | Cada elemento se gana su sitio |

### H9. Reconocer, diagnosticar y recuperarse de errores

Mensajes en lenguaje claro que dicen el problema exacto y cómo salir.

Mirar: nada de códigos ni inglés; el problema concreto («Falta el precio», no «Dato inválido»); qué hacer; junto a lo que falló; lo escrito se conserva; los errores inesperados y el «no encontrado» con el estilo y el idioma de la app.

| Nota | Criterio |
|---|---|
| 0 | Errores crípticos o ningún mensaje |
| 1 | «Algo salió mal» sin más |
| 2 | Dice el problema pero no la salida |
| 3 | Dice el problema y el siguiente paso |
| 4 | Señala el problema, propone el arreglo y conserva el trabajo |

### H10. Ayuda y documentación

Aunque no haga falta, la ayuda se encuentra, va al grano y está donde se necesita.

Mirar: ayudas junto a los campos (la escala, la unidad, qué pasa si se deja vacío); estados vacíos que dicen qué hacer; textos que explican las reglas de la base (receta congelada, precios que solo se añaden).

| Nota | Criterio |
|---|---|
| 0 | No hay ayuda en ninguna parte |
| 1 | Existe, pero no se encuentra o no sirve |
| 2 | Básica y fuera de contexto |
| 3 | Buena y casi siempre en su sitio |
| 4 | Lo justo en el momento justo |

## Carga cognitiva

Lista de 8 puntos por pantalla. 0-1 fallos: carga baja; 2-3: moderada (arreglar pronto); 4 o más: alta (arreglar ya).

- **Un solo foco:** la tarea principal se hace sin elementos que compitan.
- **Bloques:** la información va en grupos pequeños (4 o menos por grupo).
- **Agrupación:** lo relacionado se ve junto (cercanía, borde, fondo).
- **Jerarquía:** se ve al momento qué es lo más importante.
- **Una decisión cada vez:** se decide una cosa antes de pasar a la siguiente.
- **Pocas opciones:** 4 o menos opciones visibles en cada decisión.
- **Memoria:** no hace falta recordar datos de otra pantalla para actuar en esta.
- **Revelación progresiva:** lo complejo aparece cuando hace falta.

La regla de fondo: la memoria de trabajo retiene unas 4 cosas a la vez (Cowan, 2001). Con 5 a 7 opciones en un punto de decisión, agrupar; con 8 o más, la persona se salta cosas o se equivoca.

## Personas

Research Lab tiene una sola cuenta: la usa una persona en situaciones distintas, y quienes prueban sus catas la usan en su móvil, sin cuenta. Cada tarea se recorre con las 2 o 3 que más le tocan, y se reportan señales concretas, no preocupaciones genéricas.

| Persona | Situación | Preguntas | Señales de alarma |
|---|---|---|---|
| **En la tienda** | En el móvil, con una mano, interrumpida y con mala cobertura (captura, precios) | ¿La acción principal está al alcance del pulgar? ¿Se conserva lo hecho si cambia de app o se corta la red? ¿Funciona con la red lenta? ¿Los objetivos táctiles miden 44 px? | Acciones arriba del todo; lo hecho se pierde al salir; mucho texto donde bastaría elegir; objetivos pequeños o pegados |
| **Con prisa** | Registra muchos precios o evaluaciones seguidos, con teclado | ¿Termina la tarea en menos de un minuto? ¿Todo va con teclado? ¿Puede registrar el siguiente sin volver a empezar? ¿Esc cierra los diálogos? | Pasos o confirmaciones de más en lo que no tiene riesgo; uno a uno donde lo natural es en lote; animaciones que hacen esperar |
| **Con teclado o lector de pantalla** | Solo teclado, lector de pantalla o zoom al 200 % (WCAG 2.2 AA, [DESIGN.md](DESIGN.md#accessibility)) | ¿La tarea entera se hace con teclado? ¿El foco se ve y sigue un orden lógico? ¿Se anuncian la carga, el éxito y los errores? ¿Algo se dice solo con color? | Acciones solo con puntero; foco invisible o perdido tras borrar; cambios que no se anuncian; tiempos límite sin forma de alargarlos |
| **Probando los bordes** | Textos larguísimos, campos vacíos, emoji, recargar a mitad, dos pestañas, doble clic | ¿Qué pasa con 0, 1 y muchísimos elementos? ¿Recargar a mitad pierde datos? ¿Hay acciones que parecen funcionar y no hacen nada? | Fallos silenciosos; errores que dejan la pantalla rota; vacíos que no dicen qué hacer; datos perdidos al recargar o volver |
| **Volviendo semanas después** | Recuerda poco de cómo funcionaba o en qué se quedó | ¿Se ve en 5 segundos qué hacer? ¿Los términos se entienden sin el glosario? ¿Dice qué viene después de cada acción? | Iconos sin texto; términos sin explicar; no saber si algo se guardó; próximos pasos ambiguos |
| **Quien prueba** | Familia o amigos que reciben el móvil para puntuar una cata; no tienen cuenta ni conocen la app ([vision.md](../vision.md)) | ¿Entiende cada escala sin explicación? ¿Puede puntuar sin ver lo que puntuaron los demás? ¿Sabe cuándo ha terminado y a quién devolver el móvil? | Notas o comentarios de otros a la vista antes de puntuar (sesgo en una cata a ciegas); términos internos; un paso que solo sabe hacer quien tiene la cuenta |

## Estados

Cada acción y cada pantalla pasa por estos estados. Las capturas de la e2e muestran la pantalla ya cargada: los estados que pasan se revisan en el código y, si se puede, en la app con la red lenta. Si un estado no está construido, es un hallazgo aunque no esté en el diff. Cómo se implementa cada uno en esta app está en la matriz de [ux-audit.md](ux-audit.md#implementación-estándar-matriz-de-estados).

| Estado | Qué debe ver la persona | Estándar |
|---|---|---|
| Navegar (la página carga) | Una señal al momento si tarda más de 1 s, sin que la página salte al llegar | H1; límites de respuesta de Nielsen; CLS ≤ 0,1 |
| Enviar | El botón dice que trabaja, no se envía dos veces y sigue enfocable | H1; SC 4.1.3 |
| Éxito sin cambiar de página | Qué se guardó, con un aviso que se anuncia | H1; SC 4.1.3 |
| Éxito que cambia de página (crear, borrar) | En la página de destino, qué pasó | H1 |
| Error de validación | Junto al campo, con el foco en el primero y lo escrito conservado | SC 3.3.1; SC 3.3.3 |
| Error del servidor o de red | Qué falló y cómo seguir, junto a lo que lo causó; nunca solo en un aviso que se cierra solo | H9; SC 3.3.3 |
| Error inesperado | Una página de la app, en español, con «Reintentar» | H9 |
| No encontrado (de otro usuario, o una URL mal copiada o con un id mal formado) | Una página de la app, en español, con la vuelta al nivel superior | H9; H4 |
| Lista vacía | Qué es y cuál es el siguiente paso | H1; H10 |
| Buscar o filtrar | Que los resultados están cambiando; el recuento, anunciado | H1; SC 4.1.3 |
| Borrar | Confirmación con la consecuencia, y después el foco en un sitio lógico | H3; H5; SC 2.4.3 |
| Guardar algo que no se puede deshacer (un precio, un experimento «Realizado», que congela la receta) | Antes de guardar, qué no tendrá vuelta atrás y su consecuencia; o una forma de revisarlo, confirmarlo o revertirlo | H5; H3; SC 3.3.4 |
| Página vieja (volver atrás tras borrar, otra pestaña abierta) | Que eso ya no existe o cambió, antes de escribir en ella; lo escrito no se pierde al guardar | H9; H5 |
| Llegar a un formulario por un enlace o un ancla («Nuevo producto») | El foco en el formulario (su título o su primer campo), no arriba de la página | H7; SC 2.4.3 |
| Salir con cambios sin guardar | Un aviso antes de perderlos, en los formularios largos | H5 |
| Sin conexión | Que no hay red y qué pasa con lo hecho | H1; H9 |
| Espera larga (más de 10 s) | Progreso | H1; límites de respuesta de Nielsen |

**Casos límite** que se prueban en cada tarea: textos muy largos (100 o más caracteres, sin espacios) y muy cortos; acentos, «ñ» y emoji; números grandes y decimales; ninguna, una y muchas filas; un `select` con muchas opciones (decenas de productos); fechas que cambian un cálculo (un precio posterior al experimento, un experimento sin fecha); doble clic en enviar; recargar a mitad; volver atrás tras enviar; dos pestañas a la vez.
