# Glosario

Un término, un significado. La UI usa la columna "Término". El código y la base usan la columna "En la base". Si aparece un concepto nuevo, se añade aquí antes de usarlo.

## Núcleo común

| Término | En la base | Significado |
|---|---|---|
| Entrar / Salir | Supabase Auth | Iniciar y cerrar sesión, con contraseña o con passkey. La UI usa siempre este par |
| Proyecto | `research_projects` | Una investigación con objetivo y alcance. Su `module` dice de qué tipo es (`food`, `tools` o `knowledge`). Estados: planificado, activo, en pausa, terminado y archivado. Lo normal es archivarlo; solo se borra uno vacío (sin recetas, hipótesis, hallazgos, informes, fuentes, adjuntos, evaluaciones de herramientas ni preguntas de conocimiento), y su clave no se reutiliza. Tiene una clave y puede tener un área. Su tipo no cambia |
| Clave | `research_projects.key`, `key_number` | El código corto de un proyecto: `ALI-1`, `HER-1`, `CON-1` (y `COM-` cuando llegue compras). Prefijo del tipo y siguiente número del dueño en ese tipo. La asigna la base al crear el proyecto y no cambia nunca. Se cita en commits, conversaciones y en el contexto para la IA. Ver [nomenclature.md](nomenclature.md) |
| Área | `areas`, `research_projects.area_id` | El tema con el que la persona usuaria agrupa sus proyectos («Comida y bebida», «Software»). Es un vocabulario propio y distinto del tipo (Módulo). Es opcional («Sin área»), su nombre no se repite (sin distinguir mayúsculas) y un área en uso no se borra. Ver [nomenclature.md](nomenclature.md) |
| Módulo | `research_projects.module` | Lo propio de un tipo de investigación (alimentos, herramientas y conocimiento ahora, compras en el futuro). El resto es el núcleo común. Ver `architecture.md` |
| Ingrediente | `ingredients` | La materia genérica: cacao, leche, azúcar. No tiene precio ni etiqueta |
| Producto | `products` | Una presentación comercial concreta de un ingrediente: marca, nombre, tamaño del envase y unidad. Munné 5 oz y Munné 16 oz son dos productos |
| Unidad | `products.unit` | `g`, `ml` o `unit` (en la UI, "ud."). Las cantidades de las recetas van siempre en la unidad del producto |
| Producto en uso | — | El que tiene precios o aparece en alguna receta. Su tamaño y su unidad ya no cambian: otra presentación es otro producto |
| Proveedor | `suppliers` | Dónde se compra o se vio el precio: un supermercado, una tienda en línea. Se renombra; uno sin precios se borra; uno con precios se une con el bueno («Unir proveedores»: mueve sus precios al otro y borra el mal escrito) |
| Precio | `product_prices` | Una observación del precio de un producto en una fecha. Solo se añade; nunca se edita ni se borra: uno equivocado se anula. Por ahora, siempre en DOP |
| Anulación | `product_prices.voided_on`, `void_reason` | Un precio equivocado se anula con su motivo. Sigue en el historial, marcado, y deja de contar en los costes y en el «último precio». Es definitiva: si se anuló el malo, se añade el bueno otra vez |
| Fuente | `sources` | De dónde sale un dato: bibliográfica, comercial (la página de un precio), etiqueta, observación u otra |
| Ficha nutricional | `product_nutrition` | Los valores de la etiqueta (o de una referencia oficial) por la porción que declara (`basis_quantity`) |
| Nota de excepción | `notes` | Lo que no siguió el proceso normal. Empieza con una etiqueta: `Referencia:`, `Derivado:`, `Máximo:`, `Confirmado por el usuario:`, `No importado:`, `Observación:` o `Pendiente:` |
| Hipótesis | `hypotheses` | Lo que se cree y se quiere poner a prueba. Se crea en la app, antes del resultado. Estados: pendiente, en prueba, respaldada, refutada e inconclusa. Su enunciado y su razonamiento se congelan en cuanto un experimento realizado la pone a prueba (el veredicto sí cambia), y solo se borra sin experimentos |
| Hallazgo | `findings` | Lo que se concluyó, con su nivel de evidencia. Un dato con su base no es un hallazgo: es una comprobación (herramientas) o una afirmación (conocimiento) |
| Nivel de evidencia | `findings.evidence_level` | Confirmado (comprobado), preliminar (observado o derivado, sin confirmar) y anecdótico (no controlado) |
| Adjunto | `attachments` | Una foto, etiqueta, factura o documento guardado en Storage |
| Captura | `product_captures` | De 1 a 3 fotos de un producto (el producto, su etiqueta o el precio) guardadas para registrarlo después. Se llama «Producto N» hasta que tiene nombre. Las fotos van en el bucket `product-captures`; el agente las lee y crea el producto y su precio. Ver [product-capture.md](product-capture.md) |
| Estado de una captura | `product_captures.status` | Subiendo, pendiente (espera al agente), procesada (ya es un producto con su precio), por revisar (las fotos no se leen o falta algo: la mira la persona) y descartada (no va a ser un producto). **Incompleta** no se guarda: es la que lleva más de una hora subiendo, porque la subida no terminó. Una procesada no se borra |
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
| Veredicto | `hypotheses.status` | El estado de una hipótesis tras la evidencia: respaldada, refutada o inconclusa. Es solo de las hipótesis: una evaluación de herramienta tiene recomendación y decisión |
| Coste a precios de su fecha | `v_experiment_summary` | El coste de un experimento con el último precio visto en su fecha o antes. Los precios posteriores no lo cambian |

## Módulo de herramientas

Validar una herramienta o dependencia frente a lo que ya se usa. Detalle en `database-design.md` (decisiones 17 a 24).

| Término | En la base | Significado |
|---|---|---|
| Herramienta | `tools` | Cualquier dependencia: repo, paquete, librería, app, servicio, skill, plugin, servidor MCP, agente o acción de GitHub. Su nombre es `owner/repo` en GitHub o el del paquete en npm |
| Tipo | `tools.kind` | `library`, `cli`, `app`, `service`, `skill`, `plugin`, `agent`, `mcp_server`, `github_action` u `other` |
| Repositorio | `workspaces` | Un repo del usuario donde se usa o se evalúa una herramienta: nombre, URL, stack y notas |
| Ámbito | `workspace_id` | Dónde vale una evaluación o una adopción: un repositorio, o **global** (sin repositorio: todo el entorno, `~/.claude`) |
| Evaluación | `tool_evaluations` | Validar una herramienta en una revisión y para un ámbito, con una pregunta. Estados: planificada, realizada (`completed`) y cancelada. Una realizada es historia: no cambia de herramienta, revisión ni ámbito |
| Revisión | `tool_evaluations.revision` | El commit o la versión que se evaluó. Si el repo cambia, se hace otra evaluación |
| Pregunta | `tool_evaluations.question` | Lo que se quiere saber (por ejemplo, «¿conviene usarla en todo el entorno?») |
| Comprobación | `tool_checks` | Una afirmación sobre un criterio, con su resultado, su base y su evidencia |
| Criterio | `tool_checks.criterion` (`tool_criterion`) | Qué se mira. Licencia (`license`), Mantenimiento (`maintenance`), Qué instala y dónde (`footprint`), Seguridad (`security`), Datos y red (`privacy`), Coste: contexto, tokens, dinero o plan (`cost`), Solapamiento con lo que ya se usa (`overlap`) y Encaje con el objetivo y el stack (`fit`). La lista puede crecer |
| Resultado | `tool_checks.result` | A favor (`favorable`), En contra (`unfavorable`), Bloquea (`blocking`) o Sin determinar (`null`, «—») |
| Base | `tool_checks.basis` | De dónde sale la comprobación: Observado (`observed`: lo ejecuté y lo vi), Leído (`read`: en el código o los archivos de esa revisión), Deducido (`inferred`) o Declarado (`claimed`: lo dice su documentación, sin comprobar) |
| Evidencia | `tool_checks.evidence` | Dónde verlo: ruta:línea, commit o comando. Obligatoria en Observado y Leído |
| Recomendación | `tool_evaluations.recommendation` | Lo que recomienda el agente: Adoptar (`adopt`), Adoptar con condiciones (`adopt_with_conditions`), Solo una parte (`partial`) o No adoptar (`reject`) |
| Decisión | `tool_evaluations.decision`, `decided_on` | Lo que decide el usuario, con los mismos valores que la recomendación. Puede no coincidir con ella |
| Condiciones | `tool_evaluations.conditions` | Lo que debe cumplirse para adoptar (en «Adoptar con condiciones») |
| Limitaciones | `tool_evaluations.limitations` | Lo que la evaluación no cubrió |
| Evaluación anterior | `baseline_evaluation_id` | La evaluación contra la que se compara otra, normalmente de la misma herramienta en una revisión anterior |
| Adopción | `tool_adoptions` | Que una herramienta se usa, en un ámbito: Completa (`full`) o En parte (`partial`), con su versión y fechas. Solo una activa por herramienta y ámbito |
| Inventario | `v_tool_inventory` | Las adopciones activas: qué se usa y dónde. No copia `package.json`: solo lo evaluado o lo que sirve para comparar. En la app no es una sección: cada herramienta dice dónde está en uso en su fila del catálogo |
| En uso | `tool_adoptions` sin `removed_on` | Una herramienta con una adopción vigente. La fila del catálogo lo dice («En uso: research_lab 4.13.3 · Global») y un filtro la reúne. «En uso pero rechazada» es la que, además, tiene como decisión «No adoptar»; mientras el usuario no decide, cuenta la recomendación del agente |
| Nueva versión | `tools.latest_version` | Existe una versión más nueva que la de la evaluación vigente: toca evaluarla otra vez. La última versión conocida la anota el agente cuando va a hacer una evaluación, con la misma clase de referencia que la revisión (versión o commit); `latest_checked_on` dice cuándo se consultó |

## Módulo de conocimiento

Investigar para decidir a partir de teoría, pruebas y experiencia, no de código (Herramientas) ni de datos medidos (Alimentos). Definido por el usuario el 2026-12-07: «investigación que lleva a decisiones, basada en la teoría, las pruebas y la experiencia». Detalle en `database-design.md` (decisiones 30 a 34).

| Término | En la base | Significado |
|---|---|---|
| Conocimiento | `research_projects.module = 'knowledge'` | El tipo de proyecto. Clave `CON`. Un proyecto agrupa las preguntas de un tema general, que sirva a cualquier proyecto del usuario (por ejemplo, la UX de una app web); dónde se aplicó cada decisión lo dice su aplicación |
| Pregunta | `knowledge_questions` | Lo que hay que decidir, con su contexto. Pasa por cuatro estados, que salen de lo registrado: Abierta, Decidida, Aplicada y Comprobada |
| Afirmación | `knowledge_statements` | Lo que se sabe sobre la pregunta: una frase con su base, su fuente, la fecha de la fuente, dónde verlo y cuándo se anotó (`noted_on`). No es un «Hallazgo», que es lo que se concluye |
| Base | `knowledge_statements.basis` | Los mismos valores que en herramientas: Observado (`observed`), Leído en la fuente original (`read`), Deducido (`inferred`) o Declarado por un tercero sin comprobar (`claimed`) |
| Fecha de la fuente | `knowledge_statements.source_date` | La fecha que da la fuente, tal como la da («24/04/1994; revisado el 30/01/2024»). Una afirmación vale mientras su fuente siga vigente |
| Opción | `knowledge_options` | Una forma de resolver la pregunta, con lo que tiene a favor y en contra |
| Recomendación / Decisión | `knowledge_questions.recommendation` / `decision`, `decided_on`, `chosen_option_id` | La recomendación es del agente; la decisión, de la persona usuaria, con su fecha y, si la hay, la opción elegida. Pueden no coincidir |
| Aplicación | `applied_in`, `applied_on` | Dónde y cuándo se llevó a la práctica la decisión: un commit, una pantalla, un documento |
| Resultado | `outcome`, `outcome_notes`, `checked_on` | Qué pasó al aplicarla: Funcionó (`worked`), En parte (`partial`) o No funcionó (`failed`), y cuándo se comprobó |
