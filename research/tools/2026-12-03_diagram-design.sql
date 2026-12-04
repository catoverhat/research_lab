-- Evaluation of cathrynlavery/diagram-design for the user's projects (global scope, 2026-12-03),
-- in project HER-1, and its adoption: the skill alone, installed in ~/.claude/skills, manual only.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'cathrynlavery/diagram-design', 'skill', 'https://github.com/cathrynlavery/diagram-design',
  'MIT', 'Cathryn Lavery (LittleMight)',
  'Dibuja diagramas como un solo archivo HTML con SVG, en un estilo editorial con los colores de tu marca: 54 tipos (arquitectura, flujo, secuencia, modelo de datos, Gantt…). Redibuja Mermaid, draw.io, Excalidraw y PlantUML, y exporta a SVG o PNG.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'cathrynlavery/diagram-design'),
  null,
  '¿Sirve para hacer diagramas que publicar desde mis proyectos, y cuándo usarla en lugar de dataviz o Mermaid?',
  'completed', '8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6', '2026-12-03',
  'adopt_with_conditions',
  'Instalar solo la skill (skills/diagram-design del commit 8a6398c) en ~/.claude/skills, sin el plugin ni sus comandos, y con disable-model-invocation: true para que solo se active con /diagram-design; hay que volver a ponerlo tras cada actualización. La regla de qué herramienta usar va en ~/.claude/CLAUDE.md: datos, con dataviz; estructura o proceso en un documento de Git, con Mermaid; para publicar, con diagram-design, y nunca para gráficas de datos. No se usa en research_lab: sus documentos siguen en Mermaid y las gráficas de la app con recharts y dataviz. Sin DIAGRAM_DESIGN_AUTO_REPORT. Sus scripts, con python3 (3.14), no con python (3.8). Fuentes del sistema en los diagramas privados. Cada actualización es una evaluación nueva.',
  'No se ejecutaron sus scripts ni se generó ningún diagrama. De SKILL.md (403 líneas) se leyeron el encabezado y las partes de marca, geometría e incidencias. No se revisaron el servidor MCP ni los ejemplos HTML, salvo la plantilla. Que no tenga telemetría lo dice PRIVACY.md; en el código solo se buscaron llamadas de red en scripts/.',
  'adopt_with_conditions', '2026-12-03',
  'Confirmado por el usuario: adoptar e instalar, con activación solo manual (/diagram-design).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'cathrynlavery/diagram-design')
     and revision = '8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT. Los iconos que incluye son de Tabler (MIT) y Simple Icons (CC0).',
   'LICENSE:1-3; THIRD_PARTY_LICENSES.md'),
  ('maintenance', 'favorable', 'read',
   '521 commits desde abril de 2026, 17 en diciembre y el último el 01/12/2026, con al menos 5 colaboradores. Un bot sube la versión en cada fusión (2.6.192).',
   'git log --format=%ad --date=format:%Y-%m | sort | uniq -c; git shortlog -sn HEAD; .claude-plugin/plugin.json'),
  ('footprint', 'favorable', 'read',
   'Sin hooks. La skill sola son 336 archivos (6,7 MB); el plugin del marketplace copia el repositorio entero (36 MB) y añade 7 comandos. Escribe los colores de tu marca en su propio style-guide.md y los perfiles en ~/.diagram-design/profiles/.',
   'git ls-files | grep -iE ''hook|settings.json'' = vacío; du -sh skills/diagram-design; PRIVACY.md:28'),
  ('security', 'favorable', 'read',
   'Los scripts son Python local y solo leen el diagrama o escriben a su lado. report_issue.py abre una incidencia con gh solo cuando aceptas el borrador, salvo con DIAGRAM_DESIGN_AUTO_REPORT=1. La plantilla no lleva <script>.',
   'skills/diagram-design/SKILL.md:398-401; skills/diagram-design/scripts/report_issue.py:1-19, 268-345; grep -c ''<script'' assets/template.html = 0'),
  ('privacy', 'favorable', 'read',
   'En scripts/ no hay llamadas de red, salvo gh en report_issue.py. Al abrir un diagrama se cargan fuentes de Google Fonts, y eso se evita con las fuentes del sistema.',
   'grep -nE ''urllib|requests|socket|urlopen'' skills/diagram-design/scripts/*.py; skills/diagram-design/assets/template.html:7; PRIVACY.md:22'),
  ('cost', 'favorable', 'read',
   'Gratis. Con activación manual su descripción no ocupa contexto; al usarla carga SKILL.md (36 KB, unos 9.000 tokens) y una referencia por tipo. Exportar a PNG exige Playwright con Chromium.',
   'wc -c skills/diagram-design/SKILL.md = 36120; README.md:582'),
  ('overlap', 'unfavorable', 'observed',
   'No hay nada parecido en el inventario, pero también hace gráficas de datos (barras, líneas, dispersión), como la skill dataviz. Se resuelve con la activación manual y la regla de ~/.claude/CLAUDE.md.',
   'v_tool_inventory, 03/12/2026; descripción de SKILL.md:3'),
  ('fit', 'favorable', 'observed',
   'Encaja para diagramas que se publican: arquitectura de las apps, presentaciones, documentos para otras personas. No para research_lab, cuyos documentos ya usan Mermaid; el propio README recomienda Mermaid para diagramas que viven en Git y cambian.',
   'docs/architecture.md:7-9 (research_lab); README.md:247, 843')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes) values (
  (select id from public.tools where name = 'cathrynlavery/diagram-design'),
  null, 'partial', '8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6', '2026-12-03',
  'Solo la skill, en ~/.claude/skills/diagram-design, con disable-model-invocation: true (se usa con /diagram-design). Sin el plugin, sus comandos, el servidor MCP ni la acción de GitHub.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'cathrynlavery/diagram-design') is distinct from array[8, 7, 1, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory where tool_name = 'cathrynlavery/diagram-design') <> 1 then
  raise exception 'inventory does not have the adoption';
end if;
