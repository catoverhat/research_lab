# Glosario

Un término, un significado. La UI usa la columna "Término". El código y la base usan la columna "En la base". Si aparece un concepto nuevo, se añade aquí antes de usarlo.

## Núcleo común

| Término | En la base | Significado |
|---|---|---|
| Entrar / Salir | Supabase Auth | Iniciar y cerrar sesión, con contraseña o con passkey. La UI usa siempre este par |
| Proyecto | `research_projects` | Una investigación con objetivo y alcance. Estados: planificado, activo, en pausa, terminado y archivado. Lo normal es archivarlo, no borrarlo |
| Módulo | — | Lo propio de un tipo de investigación (alimentos ahora, compras en el futuro). El resto es el núcleo común. Ver `architecture.md` |
| Ingrediente | `ingredients` | La materia genérica: cacao, leche, azúcar. No tiene precio ni etiqueta |
| Producto | `products` | Una presentación comercial concreta de un ingrediente: marca, nombre, tamaño del envase y unidad. Munné 5 oz y Munné 16 oz son dos productos |
| Unidad | `products.unit` | `g`, `ml` o `unit` (en la UI, "ud."). Las cantidades de las recetas van siempre en la unidad del producto |
| Producto en uso | — | El que tiene precios o aparece en alguna receta. Su tamaño y su unidad ya no cambian: otra presentación es otro producto |
| Proveedor | `suppliers` | Dónde se compra o se vio el precio: un supermercado, una tienda en línea |
| Precio | `product_prices` | Una observación del precio de un producto en una fecha. Solo se añade; nunca se edita. Por ahora, siempre en DOP |
| Fuente | `sources` | De dónde sale un dato: bibliográfica, comercial (la página de un precio), etiqueta, observación u otra |
| Ficha nutricional | `product_nutrition` | Los valores de la etiqueta (o de una referencia oficial) por la porción que declara (`basis_quantity`) |
| Nota de excepción | `notes` | Lo que no siguió el proceso normal. Empieza con una etiqueta: `Referencia:`, `Derivado:`, `Máximo:`, `Confirmado por el usuario:`, `No importado:`, `Observación:` o `Pendiente:` |
| Hipótesis | `hypotheses` | Lo que se cree y se quiere poner a prueba. Estados: pendiente, en prueba, respaldada, refutada e inconclusa |
| Hallazgo | `findings` | Lo que se concluyó, con su nivel de evidencia |
| Nivel de evidencia | `findings.evidence_level` | Confirmado (comprobado), preliminar (observado o derivado, sin confirmar) y anecdótico (no controlado) |
| Adjunto | `attachments` | Una foto, etiqueta, factura o documento guardado en Storage |
| Informe | `research_reports` | Una versión numerada del informe de un proyecto, en Markdown |
| Desconocido | `null` | Lo que no se sabe. Se muestra como "—" y nunca como 0 |
| Parcial | `ingredients_without_*` | Un total al que le falta algún dato (precio o nutrición). Siempre se dice: "faltan 2 precios" |

## Módulo de alimentos

| Término | En la base | Significado |
|---|---|---|
| Receta | `formulations` | Una versión de una receta: código (F05), versión (v1, v2…) y composición. En el código se llama *formulation*; en la UI, siempre "receta" |
| Versión nueva | `formulations.version`, `parent_id` | La copia de una receta con su versión siguiente, para cambiarla sin tocar la anterior. Empieza como borrador |
| Composición | `formulation_ingredients` | Qué productos lleva una receta y en qué cantidad (en la unidad del producto). Sus notas son anotaciones, no composición |
| Ración | `servings`, `serving_size`, `serving_unit` | Cuántas raciones da el lote y de qué tamaño (por ejemplo, 1 ración de 250 ml) |
| Lote | — | Todo lo que sale de preparar una receta una vez. El coste "por lote" es el de todos sus ingredientes |
| Estado de la receta | `formulations.status` | Borrador, propuesta, probada, validada y descartada. Es una etiqueta de trabajo: no congela nada |
| Experimento | `experiments` | Una ejecución de una receta en una fecha, con sus condiciones y observaciones. Una receta puede tener muchos |
| Planificado | `status = 'planned'` | Experimento que aún no se hizo. Puede no tener fecha |
| Realizado / fallido | `status = 'completed'` / `'failed'` | Experimento registrado: ya es historia. Necesita fecha y no vuelve a planificado ni a cancelado; si se registró por error, se borra |
| Congelada | — | Receta con al menos un experimento realizado o fallido. Su composición ya no cambia; para cambiarla, versión nueva |
| Evaluación sensorial | `sensory_evaluations` | Una nota por evaluador y atributo, en su escala (`scale`). `overall` es la nota global ("Global" en la UI). Solo en experimentos realizados o fallidos. La definición de cada atributo vive en `src/modules/food/experiments/sensory.ts`; el porqué de las escalas, en `docs/scales.md` |
| Escala | `sensory_evaluations.scale` | Con qué se puntuó una nota: `hedonic` (agrado) o `jar` (ajuste). Solo puntos enteros: cada punto es una frase, y quien evalúa elige frases, no números |
| Agrado | `scale = 'hedonic'`; atributos `overall`, `apariencia` | Cuánto gusta, en la escala hedónica de 9 puntos: 1 = me disgusta muchísimo, 5 = ni me gusta ni me disgusta, 9 = me gusta muchísimo. Más alto es mejor |
| Ajuste | `scale = 'jar'`; atributos `sabor`, `aroma`, `dulzor`, `amargor`, `espesor` y los que añade cada proyecto | Cómo está frente a como le gusta a quien prueba (escala JAR, "justo como me gusta"): −2 = le falta mucho, 0 = justo, +2 = se pasa mucho. Lo mejor es 0; el signo dice qué corregir |
| Justo | `score = 0` en el ajuste | El punto ideal del ajuste. Con JAR se cuentan las respuestas a cada lado: le falta, justo, se pasa |
| Evaluador | `sensory_evaluations.evaluator` | Quien prueba y puntúa (no quien preparó la receta): un nombre, o un código si la cata es anónima. Se propone el nombre de la persona usuaria (Cuenta) mientras no haya evaluado ese experimento. Volver a registrar al mismo evaluador corrige sus notas |
| Referencia ("Comparar con") | `experiments.baseline_experiment_id` | El experimento contra el que se leen los resultados de otro: su control. Se elige a propósito; la sugerencia es el último experimento de la versión anterior de la receta |
| Qué cambia | — | La diferencia de composición entre la receta de un experimento y la de su referencia: las variables del experimento |
| Réplica | — | Un experimento con la misma receta que su referencia: repite la prueba para ver si el resultado se sostiene |
| Informe de experimento | — | La página de un experimento: objetivo e hipótesis, diseño, materiales y método, resultados, observaciones, conclusiones y limitaciones. Se imprime sin los formularios |
| Conclusión | `findings` (con `experiment_id`) | Un hallazgo que sale de un experimento, con su nivel de evidencia y, si aplica, la hipótesis que respalda o refuta |
| Veredicto | `hypotheses.status` | El estado de una hipótesis tras la evidencia: respaldada, refutada o inconclusa |
| Coste a precios de su fecha | `v_experiment_summary` | El coste de un experimento con el último precio visto en su fecha o antes. Los precios posteriores no lo cambian |
