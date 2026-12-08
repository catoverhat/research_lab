# Requisitos

Plataforma de investigación para decidir con evidencia, con un núcleo común y un módulo por tipo de investigación (ver [architecture.md](architecture.md)). El primer caso, del módulo de alimentos, es la optimización del chocolate caliente estilo español.

## Funcionales

| ID | Requisito | Dónde se cubre |
|----|-----------|----------------|
| RF-01 | Registrar proyectos de investigación con objetivo, alcance y estado | `research_projects` |
| RF-02 | Catálogo de ingredientes genéricos y de productos comerciales (marca y presentación) | `ingredients`, `products` |
| RF-03 | Información nutricional normalizada por producto: de su etiqueta o, si la etiqueta no tiene tabla, de una base de referencia oficial, con la fuente indicada | `product_nutrition`, `sources` |
| RF-04 | Historial de precios y disponibilidad por proveedor; un precio equivocado se anula con su motivo y no cuenta en los costes | `product_prices`, `suppliers`, `v_price_history` |
| RF-05 | Formulaciones versionadas, separadas de sus ejecuciones | `formulations`, `formulation_ingredients` |
| RF-06 | Varias ejecuciones (experimentos) por formulación, planificadas o realizadas | `experiments` |
| RF-07 | Evaluación sensorial con atributos libres (sabor, intensidad, amargor, dulzor, textura, global) | `sensory_evaluations` |
| RF-08 | Hipótesis y hallazgos con nivel de evidencia y trazabilidad hasta su fuente o experimento | `hypotheses`, `findings`, `sources` |
| RF-09 | Adjuntar fotos, etiquetas, facturas y documentos | `attachments` y el bucket `attachments` |
| RF-10 | Versiones de informes científicos | `research_reports` |
| RF-11 | Costes por gramo/ml, por lote, por ración y por experimento, con el precio del día | vistas `v_*_cost`, `v_experiment_summary` |
| RF-12 | Comparaciones sensoriales y nutricionales entre formulaciones | `v_sensory_comparison`, `v_formulation_nutrition` |
| RF-13 | Exportar todo el contexto de un proyecto en JSON para una IA | `v_research_context` |
| RF-14 | Dashboard, CRUD, gráficas e informes PDF | CRUD: fase 3 (`src/`). Dashboard, gráficas y PDF: fases 4–6 (pendiente) |
| RF-15 | Validar herramientas y dependencias frente a lo que ya se usa, con comprobaciones trazables (criterio, resultado, base y evidencia), una recomendación y la decisión de la persona usuaria | `workspaces`, `tools`, `tool_evaluations`, `tool_checks`, `v_tool_evaluation_summary`. Base de datos y pantallas hechas (lista, informe y decisión); herramientas y comprobaciones se registran por scripts |
| RF-16 | Inventario de lo que se usa y dónde, global o por repositorio | `tool_adoptions`, `v_tool_inventory`. Base de datos y pantalla hechas; las adopciones se registran por scripts |
| RF-17 | Organizar y encontrar proyectos: clave corta estable, área, búsqueda sin tildes y filtros por tipo, estado y área | `research_projects.key`, `areas`, `v_project_list` |

## No funcionales

| ID | Requisito |
|----|-----------|
| RNF-01 | Genérico: estudiar otra receta no requiere cambiar el esquema |
| RNF-02 | Los datos derivados se calculan en vistas y no se guardan |
| RNF-03 | Cada usuario solo ve y modifica lo suyo (RLS en todas las tablas) |
| RNF-04 | La historia es inmutable: los precios solo se añaden o se anulan (nunca se editan ni se borran) y las recetas probadas se congelan |
| RNF-05 | No se inventa información experimental. Lo desconocido queda `null` |
| RNF-06 | Los cambios de esquema van solo en migraciones SQL versionadas, siempre hacia adelante |
| RNF-07 | Cabe en el plan Free de Supabase. Un keepalive evita la pausa por inactividad |
| RNF-08 | Ninguna dependencia que la fase actual no necesite |
