# Diseño de la base de datos

Fuente de verdad: `supabase/migrations/`. Este documento explica el porqué; el SQL manda.

## Diagrama entidad-relación

```mermaid
erDiagram
  AREAS ||--o{ RESEARCH_PROJECTS : agrupa
  RESEARCH_PROJECTS ||--o{ FORMULATIONS : contiene
  RESEARCH_PROJECTS ||--o{ HYPOTHESES : define
  RESEARCH_PROJECTS ||--o{ FINDINGS : concluye
  RESEARCH_PROJECTS ||--o{ RESEARCH_REPORTS : publica
  RESEARCH_PROJECTS ||--o{ SOURCES : cita
  INGREDIENTS ||--o{ PRODUCTS : clasifica
  PRODUCTS ||--o| PRODUCT_NUTRITION : describe
  PRODUCTS ||--o{ PRODUCT_PRICES : registra
  SUPPLIERS ||--o{ PRODUCT_PRICES : ofrece
  FORMULATIONS ||--o{ FORMULATION_INGREDIENTS : usa
  PRODUCTS ||--o{ FORMULATION_INGREDIENTS : aparece_en
  FORMULATIONS ||--o{ FORMULATIONS : version_de
  FORMULATIONS ||--o{ EXPERIMENTS : se_ejecuta_en
  HYPOTHESES ||--o{ EXPERIMENTS : pone_a_prueba
  EXPERIMENTS ||--o{ SENSORY_EVALUATIONS : mide
  EXPERIMENTS ||--o{ EXPERIMENTS : se_compara_con
  HYPOTHESES ||--o{ FINDINGS : respalda
  EXPERIMENTS ||--o{ FINDINGS : evidencia
  SOURCES ||--o{ FINDINGS : sustenta
  SOURCES ||--o{ PRODUCT_PRICES : sustenta
  SOURCES ||--o{ PRODUCT_NUTRITION : sustenta
  PRODUCTS ||--o{ ATTACHMENTS : documenta
  EXPERIMENTS ||--o{ ATTACHMENTS : documenta
  RESEARCH_PROJECTS ||--o{ TOOL_EVALUATIONS : evalua
  TOOLS ||--o{ TOOL_EVALUATIONS : es_evaluada_en
  WORKSPACES ||--o{ TOOL_EVALUATIONS : acota
  TOOL_EVALUATIONS ||--o{ TOOL_EVALUATIONS : se_compara_con
  TOOL_EVALUATIONS ||--o{ TOOL_CHECKS : comprueba
  TOOLS ||--o{ TOOL_CHECKS : solapa_con
  TOOLS ||--o{ TOOL_ADOPTIONS : se_adopta
  WORKSPACES ||--o{ TOOL_ADOPTIONS : se_usa_en
  TOOL_EVALUATIONS ||--o{ TOOL_ADOPTIONS : justifica
  TOOL_EVALUATIONS ||--o{ FINDINGS : evidencia
```

Todas las tablas tienen además `owner_id → auth.users` (omitido en el diagrama).

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| 1 | Cada fila lleva `owner_id` (por defecto `auth.uid()`), y las políticas comparan solo esa columna. | Políticas simples, sin joins y con índice. Cada usuario, también los anónimos, tiene su propio espacio aislado. |
| 2 | `ingredients` es la materia genérica (cacao). `products` es una presentación comercial concreta (Munné 16 oz ≠ Munné 5 oz). | Los precios y las etiquetas son de una presentación, no de la materia. |
| 3 | `formulation_ingredients.quantity` va en la unidad del producto (`g`, `ml` o `unit`). | Coste y nutrición salen sin tablas de conversión. Las tazas o cucharadas se convierten al registrar. |
| 4 | `product_prices` solo se añade: un precio nuevo es una fila nueva, y uno equivocado no se edita ni se borra, se anula (decisión 35). | Así se conserva el historial. Un experimento se costea con el último precio observado **en o antes** de su fecha, sin guardar copias de precios. |
| 5 | Una formulación es una versión de receta: `(project_id, code, version)`, con `parent_id` apuntando a la versión anterior. | Separa la receta (F05) de sus ejecuciones. Se puede repetir F05 diez veces sin tocarla. |
| 6 | Un trigger congela la composición de una formulación (qué productos y en qué cantidad) en cuanto tiene un experimento `completed` o `failed`. | Si se editara la receta, se reescribiría en silencio lo que se usó en los experimentos pasados. Para cambiarla se crea `version + 1`. Siguen editables el nombre, las notas y el estado de la receta, y las notas de sus ingredientes. |
| 7 | `sensory_evaluations` guarda una fila por evaluador y atributo, con su escala (`scale`): `hedonic` (agrado, de 1 a 9) o `jar` (ajuste, de −2 a +2), en puntos enteros. Unos `check` validan el rango de cada escala y que `overall` sea de agrado. El atributo es texto libre. | Sirve para cualquier receta (amargor en chocolate, sal en un almuerzo) sin cambiar el esquema. Cada nota dice con qué escala se puntuó, así que las medias de escalas distintas nunca se mezclan. Por convención, `overall` es la nota global. Sustituyó a la escala de 0 a 10 el 2026-12-02 (ver [scales.md](scales.md)). |
| 8 | Hay tres ejes de evidencia: `experiments.status` (planificado o realizado), `hypotheses.status` y `findings.evidence_level` (`confirmed`, `preliminary`, `anecdotal`). | Separa lo comprobado, las hipótesis y lo pendiente. |
| 9 | La historia no se borra en cascada: un experimento bloquea el borrado de su formulación y de su hipótesis (decisión 37), y un ingrediente de receta bloquea el de su producto. Al borrar un usuario se borra todo lo suyo. | Para borrar un proyecto con experimentos hay que borrar antes esos experimentos a propósito. Lo normal es archivarlo (`status = 'archived'`); solo se borra uno vacío (decisión 36). |
| 10 | Los adjuntos van en el bucket privado `attachments`, bajo la ruta `<uid>/...`. Un `check` obliga a que `attachments.storage_path` empiece por el `owner_id`. | Las políticas de Storage y los metadatos usan la misma regla de carpeta. |
| 11 | Claves naturales únicas: `ingredients(owner, name)`, `suppliers(owner, name)`, `products(owner, brand, name, package_size, unit)`, `formulations(project, code, version)`, `research_reports(project, version)`. | Permiten importar con upsert sin duplicar. |
| 12 | Un trigger impide que un experimento `completed` o `failed` vuelva a `planned` o `cancelled`, o cambie de receta o de hipótesis (decisión 37). Borrarlo sigue permitido. | Volver atrás descongelaría su receta sin aviso. Borrar es la forma explícita de deshacerlo (confirmado por el usuario el 2026-11-27). |
| 13 | Un trigger impide cambiar `package_size` o `unit` de un producto con precios o en recetas. | Los precios son por envase y las cantidades van en su unidad: cambiarlos reescribiría el coste histórico y el sentido de las recetas. Otra presentación es otro producto. |
| 14 | Las operaciones de varios pasos son funciones SQL (`security invoker`): `create_formulation_version` (copia receta y composición a la versión siguiente) y `add_product_price` (precio, proveedor por nombre y fuente comercial). | Una transacción por operación: un fallo a mitad no deja nada a medias. Corren con el RLS de quien llama. |
| 15 | `experiments.baseline_experiment_id` ("Comparar con") es el experimento contra el que se compara este: su control o referencia. Es opcional, no puede ser él mismo y queda en `null` si se borra la referencia. | Un control elegido a propósito: no siempre es la versión anterior; puede ser la mejor receta hasta ahora (decidido por el usuario el 2026-11-27). |
| 16 | Un trigger impide registrar evaluaciones sensoriales en un experimento que no esté `completed` o `failed`. | Una nota es un resultado: un experimento planificado o cancelado no tiene resultados. |
| 17 | `research_projects.module` (`food` por defecto, o `tools`) dice qué tipo de investigación es un proyecto. | La app muestra solo las pestañas del módulo. Un tipo nuevo es un valor nuevo, no un esquema nuevo. |
| 18 | `tools` es el catálogo de dependencias (`name` es `owner/repo` en GitHub o el nombre del paquete en npm; `kind`: `library`, `cli`, `app`, `service`, `skill`, `plugin`, `agent`, `mcp_server`, `github_action` u `other`). `workspaces` son los repositorios del usuario. Ambos son únicos por `(owner_id, name)`. Una evaluación o adopción sin repositorio es **global**: todo el entorno (`~/.claude`). | Una herramienta se evalúa muchas veces y se usa en varios sitios: se describe una sola vez. |
| 19 | Una evaluación (`tool_evaluations`) se fija a una revisión (commit o versión). Realizada, no cambia de estado, herramienta, revisión ni ámbito (trigger `keep_completed_evaluations_completed`). Si el repo cambia, se crea otra evaluación que se compara con la anterior (`baseline_evaluation_id`). Una realizada exige revisión, fecha y recomendación; una no realizada no recomienda. Borrarla sigue permitido. Siguen editables sus notas, condiciones, limitaciones y la decisión. | Lo que se vio en un commit no vale para otro. Como en los experimentos (decisión 12), cambiar lo evaluado reescribiría la historia. |
| 20 | Cada comprobación (`tool_checks`) tiene un `criterion`, un `result` (`favorable`, `unfavorable`, `blocking`; `null` = sin determinar), un `statement`, una base (`basis`: `observed`, `read`, `inferred` o `claimed`) y su `evidence` (ruta:línea, commit o comando). Las bases `observed` y `read` exigen evidencia. `related_tool_id` solo va en el criterio de solapamiento. | Se distingue lo que se vio de lo que se leyó, se dedujo o lo dice la documentación. Lo que dice la documentación es `claimed` hasta verlo en el código. |
| 21 | Los criterios son el enum `public.tool_criterion` (`license`, `maintenance`, `footprint`, `security`, `privacy`, `cost`, `overlap`, `fit`). Es la única lista: el check de la columna y el recuento de criterios sin revisar de la vista leen la misma. Crece con `alter type ... add value`. | Una regla en un solo sitio. Los 8 son un punto de partida, y es el primer enum del repo. |
| 22 | La evaluación guarda dos cosas distintas: la `recommendation` (la del agente) y la `decision` (la del usuario, con `decided_on`), ambas `adopt`, `adopt_with_conditions`, `partial` o `reject`. La decisión solo va sobre una evaluación realizada. | «Veredicto» ya es el estado de una hipótesis. Quien recomienda y quien decide no son la misma persona, y pueden no coincidir. |
| 23 | `tool_adoptions` registra lo que se usa: herramienta, ámbito (`workspace_id`, `null` = global), `extent` (`full` o `partial`), versión, fechas y la evaluación que lo respalda (obligatoria y de la misma herramienta, decisión 38). Solo hay una adopción activa por herramienta y ámbito (índice único parcial, `nulls not distinct`). `v_tool_inventory` muestra las activas. | No es una copia de `package.json`: solo lo evaluado o lo que sirve para comparar. |
| 24 | Sin cascada en la historia: una evaluación bloquea el borrado de su herramienta, su repositorio y su proyecto, y una adopción el de su herramienta y su repositorio. Las comprobaciones se borran con su evaluación. Al borrar un usuario se borra todo. | Igual que la decisión 9: para borrar hay que hacerlo a propósito. |
| 25 | Cada proyecto tiene una clave (`research_projects.key`, `key_number`): `ALI-1`, `HER-1`. La asigna la base al crear el proyecto: el prefijo del tipo (función `project_key_prefix`, la única lista: `food` → `ALI`, `tools` → `HER`; un tipo sin prefijo falla) y el siguiente número del dueño en ese tipo, que sale de un contador (`project_key_counters`, uno por dueño y tipo, solo sube; lo escribe `assign_project_key`, `security definer`, que rechaza (42501) un `owner_id` que no sea el de quien llama, y ningún rol de la API lo toca) y no del máximo actual: así la clave de un proyecto borrado no vuelve. Un insert que falla deshace su número, pero uno que termina sin fila (`on conflict do nothing`) ya lo gastó: puede haber huecos, nunca repeticiones. Los proyectos existentes se numeraron por fecha de creación. Los valores por defecto `0` y `''` de `key_number` y `key` son marcadores (así los tipos de la API no exigen la clave al insertar): el trigger los reemplaza siempre y un `check` impide que se queden. | Un nombre corto y estable para citar el proyecto en commits, conversaciones y en el contexto para la IA. Qué se eligió y qué se descartó: [nomenclature.md](nomenclature.md). |
| 26 | El tipo (`module`) y la clave de un proyecto no cambian (trigger `keep_project_identity`). | Antes solo lo impedía la app. La clave se cita fuera de la base: si cambiara, las citas apuntarían a otro proyecto. |
| 27 | Las áreas (`areas`, `research_projects.area_id`) son un vocabulario controlado del usuario para categorizar por tema, independiente del tipo. Nombre único por dueño sin distinguir mayúsculas, un área en uso no se borra y un proyecto puede no tener área. | Los nombres y el porqué: [nomenclature.md](nomenclature.md). |
| 28 | La vista `v_project_list` tiene `search_text`: clave, título, objetivo, alcance y área, en minúsculas y sin tildes (`unaccent`). La lista de proyectos busca y filtra por tipo, estado y área con parámetros en la URL. | La regla de buscar sin tildes vive en la base, no en cada pantalla. |
| 29 | Una captura de producto (`product_captures`) son de 1 a 3 fotos que el agente lee después para crear el producto y su precio. Las fotos van en su propio bucket privado, `product-captures` (solo imágenes, también HEIC, hasta 10 MB), bajo `<uid>/<captura>/` con las mismas cuatro políticas de carpeta que `attachments`. La tabla guarda el estado: `uploading`, `pending`, `processed` (con su producto), `needs_review` o `discarded` (con lo que falta o el motivo). El número («Producto N») lo asigna la base por dueño, y un trigger (`guard_capture_status`) solo deja avanzar: `processed` y `discarded` son finales. | Las capturas se filtran (pendientes, incompletas, perdidas) y alimentan el aviso de Productos. Como el agente guarda el producto y marca la captura en la misma transacción, y solo toca una que siga en `pending`, una captura no se procesa dos veces. Borrar el producto deja la captura como registro, sin el enlace. El diseño: [product-capture.md](product-capture.md). |
| 30 | `research_projects.module` admite `knowledge` (Conocimiento, clave `CON`): investigar para decidir a partir de teoría, pruebas y experiencia, no de código ni de datos medidos. Un proyecto agrupa las preguntas de un tema general, que sirva a cualquier proyecto del usuario, no solo a Research Lab: dónde se aplicó cada decisión lo dice su aplicación. | Definido por el usuario el 2026-12-07, también que sirva a cualquier proyecto. Agrupar por tema, como HER-1, deja comparar decisiones relacionadas sin llenar la lista de proyectos. |
| 31 | Una pregunta (`knowledge_questions`) pertenece a un proyecto de tipo `knowledge` y lleva su contexto, la recomendación del agente (con su opción, si la hay) y, después, la decisión de la persona usuaria (`decision`, `decided_on`, `chosen_option_id`), la aplicación (`applied_in`, `applied_on`), el resultado (`outcome`: `worked`, `partial` o `failed`; `outcome_notes`, `checked_on`). El orden lo impone la base: sin decisión no hay aplicación, sin aplicación no hay resultado, cada pareja de texto y fecha va junta, las fechas no retroceden y las opciones elegida y recomendada son de la misma pregunta. | Que lo ilegal no se pueda escribir. La recomendación y la decisión se separan como en herramientas (decisión 22). Registrar la aplicación y su resultado deja comprobar si la decisión funcionó, que es lo que pidió el usuario. |
| 32 | El estado de una pregunta no se guarda: lo calcula `v_knowledge_questions` (Abierta, Decidida, Aplicada o Comprobada) a partir de lo registrado, junto con el número de afirmaciones por base y de opciones. | Una regla en un solo sitio: un estado guardado podría contradecir a sus datos. |
| 33 | Una afirmación (`knowledge_statements`) es una frase con su base (`basis`: los mismos cuatro valores que `tool_checks`), su fuente (`source_title`, `source_url` http o https), la fecha que da la fuente (`source_date`, texto tal como la da), dónde verlo (`evidence`) y cuándo se leyó (`noted_on`). Leído exige fuente; observado exige evidencia. Las opciones (`knowledge_options`) tienen etiqueta, cómo se haría, a favor y en contra. Opciones y afirmaciones tienen una posición única en su pregunta, y las preguntas, en su proyecto: es el orden en que se muestran. | Las mismas bases que herramientas: un vocabulario para todo el proyecto. La fecha de la fuente es texto porque las fuentes la dan como pueden («julio de 2026», «sin fecha»); una afirmación vale mientras su fuente siga vigente; no hay fecha de revisión (quitada por el usuario el 2026-12-07: ya está `checked_on`). |
| 34 | Sin cascada en la historia: una pregunta bloquea el borrado de su proyecto, y también una receta, una hipótesis, un hallazgo, un informe, una fuente o un adjunto (solo se borra un proyecto vacío, decisión 36); un precio bloquea el de su proveedor (se une, decisión 35); sus afirmaciones y opciones se borran con ella. Una opción elegida o recomendada no se borra mientras lo esté. Al borrar un usuario se borra todo. | Igual que las decisiones 9 y 24: para borrar hay que hacerlo a propósito. Ninguna de estas FK lleva cláusula `on delete` (las de `owner_id` conservan la cascada), así que borrar un usuario, que cae en cascada por todos los `owner_id`, sigue borrándolo todo. |
| 35 | Un precio mal tecleado se **anula con su motivo**: `product_prices.voided_on` y `void_reason` van juntas (`product_prices_void_pair`) y el motivo no puede estar en blanco (`product_prices_void_reason_not_blank`). A `authenticated` se le quitan `update` y `delete` de la tabla y solo se le da `update (void_reason)`; el trigger `guard_price_void` (antes de insertar o actualizar) rechaza un precio que nace anulado, rechaza quitar o cambiar un motivo (la anulación es definitiva: si se anuló el equivocado, se añade el precio otra vez) y pone `voided_on` con la fecha de hoy en Santo Domingo, la misma que usa la app, así que nadie la elige. Los borrados en cascada (un producto) y el `set null` de la fuente son acciones referenciales que corren como dueño de la tabla y no se bloquean; el trigger solo las deja pasar si no cambian nada más. Las vistas dejan el precio anulado en `v_price_history` (con sus dos columnas) y lo excluyen de `v_product_unit_cost`, de `v_experiment_summary` y del historial de `v_research_context`. La única excepción es unir proveedores (`merge_suppliers`, decisión 36): cambia el `supplier_id` de sus precios, anulados o no, y ninguna otra columna. El trigger solo la deja pasar con una marca de transacción (`research_lab.merging_suppliers`) que pone esa función; la marca no es el candado (cualquiera puede ponerla), lo es que `authenticated` no tiene `update` sobre `supplier_id`, así que su `update` falla con 42501 antes del trigger, y solo la función, que corre como dueño de la tabla, llega hasta él. | Decidido por el usuario el 2026-12-08 (CON-1, pregunta 3). El «hoy» de la base (la fecha por defecto de un precio y el coste de un experimento planificado en `v_experiment_summary`) es el de Santo Domingo, el mismo que usa la app, no el `current_date` de la sesión (UTC). «Los precios solo se añaden» vivía solo en la app y la base dejaba borrarlos: ahora lo impone la base. La app antes de guardar avisa si un precio es más del doble o menos de la mitad del último válido, pero esa pregunta es de la pantalla, no una regla de datos. |
| 36 | Solo se borra un proyecto vacío, sin liberar su clave: las FK de recetas, hipótesis, hallazgos, informes, fuentes y adjuntos a `research_projects` no tienen acción referencial (antes cascada o `set null`), igual que las de preguntas y evaluaciones. El número de clave sale de `project_key_counters` y no retrocede. Un proveedor con precios no se borra (la FK de `product_prices.supplier_id` ya no es `set null`): se une con el bueno con `merge_suppliers(p_from, p_into)`, que en una transacción mueve todos sus precios, anulados incluidos, y borra el proveedor equivocado. Es `security definer` (`search_path` vacío, `execute` solo para `authenticated`) y comprueba a mano que ambos proveedores sean del usuario y distintos; uno ajeno o inexistente da `P0002`, y el mismo dos veces, `23514`. Renombrar un proveedor no cambia nada: ya era un `update`, y un nombre repetido da `23505`. | Decidido por el usuario el 2026-12-08 (CON-1, pregunta 5): archivar sigue siendo lo normal para un proyecto que ya no se usa, y borrar queda para el que se creó por error. Antes borrar un proyecto arrastraba sus recetas, informes y hallazgos, y la clave del último se reutilizaba. Unir mueve los precios porque la observación es la misma y solo su nombre estaba repetido: por eso es la única excepción a «un precio no cambia». Los tests: `empty_projects_and_supplier_merge.sql`. |
| 37 | Una hipótesis se escribe antes del resultado y no se reescribe después: el trigger `freeze_tested_hypotheses` (antes de actualizar `statement` o `rationale`) rechaza (`23514`) el cambio de su enunciado o de su razonamiento en cuanto un experimento `completed` o `failed` la pone a prueba (`experiments.hypothesis_id`). Su `status` (el veredicto) cambia siempre, y guardar el mismo texto no cuenta como cambio. Un experimento planificado no la congela. Hasta entonces se edita. `experiments.hypothesis_id` ya no es `set null`: cualquier experimento, también uno planificado, bloquea el borrado de su hipótesis (`23503`), y sin experimentos se borra. Un experimento realizado conserva la hipótesis que puso a prueba: puede pasar de ninguna a una (si se olvidó enlazarla), pero no cambiar a otra ni quedarse sin ella (el trigger de la decisión 12, que vigila también `hypothesis_id`; error `23514`), porque si no se podría desenlazar, editar la hipótesis y enlazarla de nuevo. Un experimento planificado o cancelado la cambia libremente. La FK es compuesta, `(hypothesis_id, owner_id)` → `hypotheses (id, owner_id)`, como en el módulo de conocimiento: un experimento no puede apuntar a la hipótesis de otro usuario (una FK no mira el RLS, y bloquearía borrarla y hasta borrar su cuenta). `authenticated` solo actualiza `statement`, `rationale` y `status`: la fecha de creación sella el preregistro y el proyecto no se mueve. Límite conocido: borrar un experimento realizado (legítimo si se registró por error) y crear otro salta el congelado; la base no lo impide, y por el camino se pierden sus evaluaciones sensoriales y lo demás que cuelga del experimento. Borrar el experimento realizado, que es la forma explícita de deshacerlo (decisión 12), la libera. Al borrar un usuario se borra todo: `no action` se comprueba al final de la sentencia, cuando la cascada ya quitó los experimentos. | Decidido por el usuario el 2026-12-08 (CON-1, pregunta 6). Una hipótesis vale si consta que se formuló antes de ver el resultado y no se reescribió después (el preregistro: COS, OSF). Como la receta probada (decisión 6). Se congela también el razonamiento, no solo el enunciado: reescribir el porqué después del resultado altera igual el registro. Si hay que reformularla, se crea otra. Los tests: `tested_hypotheses.sql`. |
| 38 | Reglas del catálogo de herramientas, en la migración `tools_catalog_rules`. (1) `tool_adoptions.evaluation_id` es `not null` y su FK ya no es `set null`: una evaluación con adopciones no se borra (`23503`). El trigger `require_adoption_evaluation_of_same_tool` (antes de insertar o de actualizar `tool_id` o `evaluation_id`) rechaza (`23514`) una evaluación de otra herramienta. (2) Un hallazgo de un proyecto con `module = 'tools'` exige `findings.tool_evaluation_id` (trigger `require_finding_evaluation_in_tools_project`, `23514`); esa FK tampoco es `set null`: una evaluación con hallazgos no se borra. En los demás tipos de proyecto el enlace sigue siendo opcional. (3) Un proyecto de herramientas no tiene hipótesis (trigger `forbid_hypotheses_in_tools_project`, `23514`); los demás tipos las siguen teniendo. (4) `tools.latest_version` y `tools.latest_checked_on` (la última versión publicada y el día en que se miró) van juntas o ambas vacías (check, como `decision` y `decided_on`); `authenticated` ya actualiza toda la tabla, así que no hacen falta más permisos. | Decidido por el usuario el 2026-12-10 (D2, D8, D10 y D11 de [tools-project-plan.md](design/tools-project-plan.md)). Una regla vive en la base: la adopción y el hallazgo siempre dicen de qué evaluación salen, y una evaluación con historia colgando no se borra. Una hipótesis no encaja en la evaluación de una herramienta. Los tests: `tools_module.sql`. |

## Vistas (todas `security_invoker = true`, así respetan el RLS de quien consulta)

| Vista | Resultado |
|-------|-----------|
| `v_price_history` | Cada precio con producto, proveedor y `unit_cost` (precio por g, ml o unidad), también los anulados, con `voided_on` y `void_reason` |
| `v_product_unit_cost` | Último precio válido (no anulado) y `unit_cost` por producto |
| `v_formulation_cost` | Coste de un lote y por ración a precios actuales, y `ingredients_without_price` |
| `v_formulation_nutrition` | Nutrición por ración (del lote completo si `servings` es null), y `ingredients_without_nutrition` |
| `v_experiment_summary` | Experimento con su coste a precios de su fecha (del lote y por ración), número de evaluaciones, `overall_score` y su referencia (`baseline_experiment_id`) |
| `v_experiment_sensory` | Por experimento, atributo y escala: número de evaluaciones, media, mínimo, máximo y desviación típica muestral (`null` con una sola evaluación). En el ajuste (JAR), además, cuántas respuestas le falta, justo y se pasa (`too_little`, `just_right`, `too_much`; `null` en el agrado) |
| `v_sensory_comparison` | Media por formulación, atributo y escala, solo de experimentos `completed` |
| `v_tool_evaluation_summary` | Por evaluación: herramienta, ámbito, estado, recomendación y decisión, y los recuentos `checks`, `favorable`, `unfavorable`, `blocking`, `undetermined` y `criteria_without_check` (criterios sin comprobación) |
| `v_tool_inventory` | Las adopciones activas: qué herramienta se usa, en qué ámbito y en qué medida |
| `v_project_list` | Cada proyecto con su clave, su área y `search_text` (para buscar sin tildes) |
| `v_research_context` | Un JSON por proyecto con todo lo necesario para retomar la investigación |

Los contadores `ingredients_without_*` avisan cuando un coste o una nutrición es parcial. Un total parcial nunca se presenta como completo, y en `v_tool_evaluation_summary` tampoco una evaluación parcial (`criteria_without_check`, `undetermined`). En `v_formulation_nutrition`, cada nutriente es `null` si algún ingrediente no tiene ese dato (las etiquetas no siempre declaran fibra o sodio), y el contador indica los ingredientes sin ficha nutricional.

## Exportar el contexto de una investigación

```sql
select context from public.v_research_context where project_id = '<uuid>';
```

Por REST, con la sesión del dueño:

```
GET /rest/v1/v_research_context?project_id=eq.<uuid>&select=context
```

El JSON incluye: el proyecto, las hipótesis, los hallazgos, las formulaciones (con ingredientes, coste y nutrición), los experimentos (con coste y evaluaciones), los productos usados (con etiqueta e historial de precios válidos: los anulados no van) y las fuentes. En proyectos `tools` añade `tool_evaluations` (cada una con sus `checks`) y `tool_inventory`. No incluye los adjuntos binarios ni los informes. Se puede pegar en una conversación nueva con una IA.

## Seguridad

- Las 21 tablas de la app tienen RLS activado, `revoke all from anon, authenticated`, `grant select, insert, update, delete to authenticated` y cuatro políticas (`select`, `insert`, `update` y `delete`) con `(select auth.uid()) = owner_id`.
- La tabla 22, `project_key_counters`, es interna: RLS activado, sin políticas y sin ningún privilegio para la API (decisión 25). Solo la escribe `assign_project_key`.
- `owner_id` tiene índice en todas las tablas (en `project_key_counters`, la clave primaria, que empieza por `owner_id`), y cada FK tiene un índice que la encabeza.
- Las vistas solo tienen `grant select to authenticated`. `anon` no ve nada salvo `public.keepalive()`.
- Las funciones son `security invoker` con `search_path = ''`. Solo son `security definer` `assign_project_key` (escribe el contador de claves) y `merge_suppliers` (mueve precios), con nombres calificados y `search_path` vacío. Las de trigger no las puede ejecutar ningún rol de la API, y las funciones de dominio solo `authenticated`.
- Los tests están en `supabase/tests/`:
  - `research_core.sql` prueba accesos permitidos y denegados (otro usuario, `anon` y Storage), el bloqueo de formulaciones, los cálculos de las vistas y el borrado de un usuario.
  - `domain_rules.sql` prueba las decisiones 12 a 14, el check de moneda y que los borrados en cascada siguen funcionando.
  - `experiment_report.sql` prueba las decisiones 15 y 16, las estadísticas de `v_experiment_sensory` y el coste por ración.
  - `tools_module.sql` prueba las decisiones 17 a 24: el trigger `keep_completed_evaluations_completed`, los checks de evaluaciones y comprobaciones, la adopción activa única, los borrados bloqueados y las vistas.
  - `project_organization.sql` prueba las decisiones 25 a 28: la clave y sus prefijos, los triggers `keep_project_identity` (tipo y clave no cambian) y `assign_project_key` (asignación de la clave; un proyecto sin clave asignada se rechaza), las áreas y `v_project_list`.
  - `empty_projects_and_supplier_merge.sql` prueba la decisión 36: un proyecto con datos no se borra y uno vacío sí, la clave no se reutiliza, el contador es inaccesible para la API, un proveedor con precios no se borra, la unión (anulados incluidos, errores, otro usuario, la marca falsificada) y que borrar un usuario sigue borrándolo todo.
  - `product_captures.sql` prueba la decisión 29: la numeración por dueño, las transiciones de estado (y las prohibidas), que una captura procesada no vuelve a `pending`, la nota obligatoria al revisar o descartar, que borrar el producto deja la captura, y el bucket privado con su límite, sus tipos y la carpeta de cada usuario.

## Importación de los datos históricos (fase 2)

Fuentes en `research/chocolate/raw-data/`:
- `chocolate_research_import_v1.5.json`: la exportación de la conversación de ChatGPT, tal como se entregó.
- `prices_2026-11-26.json`: precios verificados en la web de Supermercados Nacional, con su URL. Sustituyen a los de la conversación.

`research/chocolate/import.mjs <owner-uuid> <out.sql> [--dry-run]` genera un único bloque `do`, que se ejecuta con `pnpm exec supabase db query --file <out.sql>` (y `--remote --yes` para hosted):
- Entra como el usuario dueño (rol `authenticated` con sus claims): el RLS se aplica y `owner_id` sale de `auth.uid()`.
- Es una sola sentencia. Si falla un insert o una comprobación, no se guarda nada. Una segunda ejecución choca con las claves únicas y tampoco guarda nada.
- Antes de terminar comprueba los conteos y que el coste de cada receta en `v_formulation_cost` coincida con el calculado desde el archivo de precios.
- `--dry-run` lo hace todo y termina con un error a propósito. Es la simulación para hosted.

Decisiones de mapeo, revisadas con el usuario el 2026-11-26. Están como constantes al principio del script:
- Una presentación por producto: Munné 5 oz y 16 oz son dos productos.
- Porción explícita: cada receta es 1 ración de 250 ml (`servings`, `serving_size`, `serving_unit`).
- Cantidades confirmadas por el usuario: F03 usa 8 g de maicena; la leche es siempre Parmalat semidescremada de 1000 ml.
- Sin dato fiable, `null` y nota en el producto: la nutrición de Embajador (porción no confirmada) y la fibra dudosa de Munné.
- Evidencia: lo observado o derivado es `preliminary`, y lo que la exportación declara no controlado es `anecdotal`. Nada es `confirmed`.
- Lo que no tiene tabla (metodología, seguridad, limitaciones y la lista de lo no importado) va en `research_reports` versión 1.
- No se importan: el experimento sin receta E06 (su observación va en un hallazgo), la leche entera Líder y las fotos, que no están disponibles.

### Etiquetas nutricionales

Las fotos van a `research/<tema>/labels/` y su transcripción, confirmada por el usuario, a `raw-data/labels_<fecha>.json`. `research/apply-labels.mjs` la aplica igual que la importación: una sola sentencia, como el dueño y con `--dry-run`. Cada etiqueta crea una fuente `label` y sustituye la ficha nutricional entera del producto.
- Los valores se guardan por la porción que declara la etiqueta (`basis_quantity`), sin conversiones.
- Un valor declarado como "< x" se guarda como x, con nota en la fuente. Los totales de las recetas quedan como máximo, nunca por debajo del real.
- Si la etiqueta declara sal y no sodio, el sodio se deriva como sal ÷ 2,5 (definición del Reglamento UE 1169/2011), con nota en la fuente.
- Si la etiqueta no tiene tabla nutricional (por ejemplo, especias "100 % canela"), se usan valores de una base de referencia oficial, como USDA FoodData Central. La entrada lleva `source` con `kind = 'bibliographic'`, título y URL, y una nota que dice "referencia, no etiqueta". La foto de la etiqueta sin tabla se guarda igual. Ejemplo: `raw-data/nutrition-references_2026-11-27.json`.
- Si la tabla está incompleta, los valores que faltan se completan de la misma referencia, y la nota dice cuáles son de referencia. Ejemplo: `raw-data/labels_2026-11-27b.json`.

### Notas de excepción

Las notas (`notes` de productos, precios, recetas, ingredientes y fuentes) registran todo lo que no siguió el proceso normal. Con el tiempo muestran patrones: qué productos no traen tabla, qué datos hubo que derivar, qué confirma siempre el usuario. Para poder buscarlas y contarlas, cada excepción empieza con una de estas etiquetas:

| Etiqueta | Cuándo |
|---|---|
| `Referencia:` | El valor viene de una base de referencia, no de la etiqueta. Indica la base, el id y la URL |
| `Derivado:` | Se calculó a partir de otro dato. Indica la fórmula (por ejemplo, sodio = sal ÷ 2,5) |
| `Máximo:` | La etiqueta declara "< x" y se guarda x |
| `Confirmado por el usuario:` | Lo aportó o corrigió el usuario |
| `No importado:` | Había un dato y no se guardó. Indica por qué |
| `Observación:` | Algo que se notó y no es un dato (una coincidencia o una sospecha) |
| `Pendiente:` | Falta verificarlo |

Las notas anteriores se normalizaron con `research/chocolate/fixes/2026-11-27_normalize-notes.sql`.

### Correcciones de datos

Una corrección de datos (no de esquema) va en `research/<tema>/fixes/<fecha>_<nombre>.sql`, como cuerpo PL/pgSQL, y se ejecuta con `research/run-as-owner.mjs <owner-uuid> <body.sql> <out.sql> [--dry-run]`. Igual que la importación, es una sola sentencia que entra como el dueño. Cada `update` localiza la fila por su clave natural y por su valor actual, y comprueba cuántas filas tocó (`get diagnostics n = row_count`). Si algo no coincide, no se guarda nada.

## Atajos conocidos

- `shortcut:` las vistas suman importes sin mirar la moneda, así que el check `product_prices_currency_dop` solo acepta `DOP`. Para admitir otra moneda, en la misma migración hay que quitar el check y agrupar las vistas por `currency`.
- Las FK no comprueban que la fila referenciada sea del mismo dueño. Un usuario podría referenciar el uuid de otro, pero no leerlo (el RLS lo impide y los uuid no se pueden adivinar). Si algún día hay datos compartidos, se pasaría a FK compuestas `(id, owner_id)`.
- Cada experimento pone a prueba como máximo una hipótesis (`experiments.hypothesis_id`). Si hace falta más, se añadiría una tabla puente.
- `formulations.servings` sigue editable después de congelar la receta. Cambiarlo altera el coste por ración de los experimentos pasados.
- `shortcut:` una comprobación de solapamiento no impide que `related_tool_id` sea la propia herramienta evaluada. Si molesta, un trigger.
- Las formulaciones solo usan `products`. Un ingrediente sin marca, como el agua, se registra como producto sin precio.
