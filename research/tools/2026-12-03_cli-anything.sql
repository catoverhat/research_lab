-- Evaluation of HKUDS/CLI-Anything for research_lab (2026-12-03), in project HER-1.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'HKUDS/CLI-Anything', 'cli', 'https://github.com/HKUDS/CLI-Anything', 'Apache-2.0', 'HKUDS',
  'Colección de envoltorios de línea de comandos para que los agentes manejen programas de escritorio, un gestor (cli-hub) y un plugin de Claude Code que genera envoltorios nuevos.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'HKUDS/CLI-Anything'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Qué puede agregarse a research_lab?',
  'completed', '34f519533bc175d2fe287ab8316b0dd99bb9cc43', '2026-12-03',
  'reject',
  'Volver a mirarlo al planear la fase 5 (integración con IA), solo por su metodología (HARNESS.md): salida en JSON para agentes, --help que se describe solo, --dry-run y bloqueo de sesión. El envoltorio de Zotero, solo si la bibliografía se gestiona en Zotero.',
  'No se revisó el código de los 69 envoltorios: solo la estructura, las dependencias de mermaid, browser y zotero, y el plugin de Claude Code. No se ejecutó nada.',
  'reject', '2026-12-03',
  'Confirmado por el usuario: no adoptar; registrar la evaluación.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'HKUDS/CLI-Anything')
     and revision = '34f519533bc175d2fe287ab8316b0dd99bb9cc43'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache 2.0.',
   'LICENSE'),
  ('maintenance', 'unfavorable', 'read',
   '893 commits desde marzo de 2026, en caída: 319 en marzo, 151 en mayo, 13 en julio, 8 en septiembre y ninguno desde el 22/09/2026.',
   'git log --format=%ad --date=format:%Y-%m | sort | uniq -c'),
  ('footprint', 'unfavorable', 'read',
   'Los envoltorios son paquetes de Python que se instalan con pip, y cli-hub instala otros de terceros desde pip, npm o brew. Añadiría Python a un proyecto Node/pnpm.',
   'cli-hub/setup.py, mermaid/agent-harness/setup.py, README.md (Quick Start)'),
  ('security', 'unfavorable', 'read',
   'La meta-skill indica al agente instalar paquetes (pip install cli-anything-hub, cli-hub install <nombre>), lo que choca con «nunca se delega instalar dependencias». El plugin no trae hooks y el historial muestra arreglos de seguridad (GIMP, Sketch).',
   'cli-hub-meta-skill/SKILL.md:16, cli-hub-meta-skill/SKILL.md:91'),
  ('privacy', null, 'inferred',
   'No se revisó el código de red de los 69 envoltorios; solo afecta si se instala alguno.',
   null),
  ('cost', 'favorable', 'read',
   'El plugin para Claude Code son 5 comandos en Markdown, sin skills que se carguen solas; generar un envoltorio es un trabajo largo de 7 fases.',
   'cli-anything-plugin/commands/, cli-anything-plugin/commands/cli-anything.md'),
  ('overlap', 'unfavorable', 'read',
   'El envoltorio browser repite lo que ya hacen puppeteer-core y la e2e con capturas; mermaid, lo que GitHub ya muestra en docs/; el acceso de agentes a los datos está previsto en la fase 5 (JSON y MCP de Supabase de solo lectura).',
   'browser/agent-harness/setup.py, mermaid/agent-harness/setup.py, docs/architecture.md'),
  ('fit', 'unfavorable', 'inferred',
   'Ninguno de los 69 envoltorios cubre el stack (Next.js, Supabase, Vercel). Su generador parte del código fuente de una aplicación gráfica, y hacer uno para Research Lab sería integración con IA, que AGENTS.md deja para la fase 5.',
   'ls -d */agent-harness; cli-anything-plugin/commands/cli-anything.md')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'HKUDS/CLI-Anything') is distinct from array[8, 2, 5, 0, 1, 0] then
  raise exception 'summary does not match';
end if;
