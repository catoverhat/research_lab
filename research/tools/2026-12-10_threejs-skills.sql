-- CloudAI-X/threejs-skills (2026-12-10), in project HER-1: 13 three.js skills for Claude Code, evaluated at commit
-- 0e18186 for any of the user's projects (global). Read without running anything; three of its claims checked against
-- the three.js source at r186 and its r187 release notes. Recommendation and decision (the user, the same day): do not
-- adopt it, because no project uses three.js. Nothing installed.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'CloudAI-X/threejs-skills', 'skill', 'https://github.com/CloudAI-X/threejs-skills', 'MIT', 'CloudAI-X',
  'Trece skills de three.js r186 para Claude Code: escena, geometría, materiales, luces, texturas, animación, cargadores, shaders, posprocesado, interacción, rendimiento, React Three Fiber y optimización de glTF. Solo texto.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'CloudAI-X/threejs-skills'),
  null,
  '¿Sirve para escribir código three.js correcto en mis proyectos, actuales o futuros?',
  'completed', '0e181866f095b5f06d005133876e926515390d95', '2026-12-10',
  'reject',
  'Se leyeron el README, las 13 descripciones y partes de las skills, no las 13 enteras (unos 320 KB). Se comprobaron contra el código de three.js r186 tres de sus renombres (HDRLoader, Timer y RenderPipeline) y contra las notas de r187 sus cambios; no se ejecutó ningún ejemplo.',
  'reject', '2026-12-10',
  'Decidido por el usuario el 10/12/2026: no adoptar, porque ningún proyecto usa three.js. Para evaluarla otra vez: cuando un proyecto use three.js o React Three Fiber, y entonces instalarla solo en ese repositorio, copiada a mano desde un commit fijado (no con npx skills add).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'CloudAI-X/threejs-skills')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT, con su archivo LICENSE desde la issue #16.',
   'LICENSE (Copyright (c) 2026 CloudAI-X); issue #16'),
  ('maintenance', 'favorable', 'read',
   'Activo, pero de un solo autor: 26 commits de CloudAI-X, el último del 19/10/2026, y 5110 estrellas. Apunta a three.js r186, y r187 salió el 30/10/2026: ya va una versión por detrás (un ejemplo usa iridescenceThicknessRange, en desuso en r187).',
   'git log en 0e18186; gh api repos/CloudAI-X/threejs-skills; notas de mrdoob/three.js r187; skills/threejs-materials/SKILL.md:168'),
  ('footprint', 'favorable', 'observed',
   'Trece archivos SKILL.md (unos 320 KB de texto), sin scripts, hooks ni dependencias.',
   'Árbol del repositorio en 0e18186'),
  ('security', 'favorable', 'read',
   'Nada se ejecuta al instalarla. Sus ejemplos piden npx @gltf-transform/cli sin versión fijada, y el README instala con un CLI de terceros (npx skills add): copiarla a mano desde un commit fijado evita las dos cosas.',
   'skills/threejs-asset-pipeline/SKILL.md:15-134; README.md:13-17'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría ni llamadas de red: los ejemplos cargan three.js de un CDN con la versión fijada.',
   'skills/threejs-fundamentals/SKILL.md:59-75'),
  ('cost', 'unfavorable', 'observed',
   'Gratis, pero instalada de forma global sus 13 descripciones (unos 3900 caracteres) se cargarían en cada sesión de cada proyecto, y cada skill añade de 18 a 30 KB cuando se usa.',
   'El frontmatter de las 13 skills'),
  ('overlap', 'favorable', 'observed',
   'Ninguna herramienta del inventario cubre 3D ni three.js.',
   'v_tool_inventory (10/12/2026)'),
  ('fit', 'unfavorable', 'observed',
   'Ningún proyecto del usuario usa three.js: ni los 3 ámbitos (research_lab, shots-bar y calfit) ni los 28 repositorios locales tienen three ni @react-three/* en su package.json. El contenido sí es correcto: en r186, RGBELoader está en desuso desde r180 (HDRLoader), Clock desde r183 (Timer) y PostProcessing pasó a llamarse RenderPipeline en r183, como dicen las skills.',
   'Los package.json de los repositorios locales (profundidad 3, sin node_modules); mrdoob/three.js@r186: examples/jsm/loaders/RGBELoader.js, src/core/Clock.js, src/renderers/common/PostProcessing.js')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'CloudAI-X/threejs-skills') is distinct from array[8, 6, 2, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
