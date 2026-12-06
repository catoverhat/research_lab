-- Evaluation of colbymchenry/codegraph for research_lab (2026-12-06), in project HER-1.
-- Not installed, so no adoption is recorded.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'colbymchenry/codegraph', 'mcp_server', 'https://github.com/colbymchenry/codegraph', 'MIT', 'Colby McHenry',
  'CLI y servidor MCP que indexa el código de un proyecto en un grafo local (SQLite en .codegraph/) y da al agente una herramienta, codegraph_explore, para usar en vez de Grep y Read. Su instalador configura más de 15 agentes (Claude Code, Cursor, Codex…).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'colbymchenry/codegraph'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Le ahorra trabajo al agente en research_lab o en otro repo?',
  'completed', '2571b3d11a82e945527ae2138d3f8ffa0cd89267', '2026-12-06',
  'reject',
  'Volver a mirarlo cuando haya un repo grande, sobre todo una app que mezcle iOS con React Native o Expo. Entonces: instalarlo desde npm con la versión fija; codegraph install --location=local --no-permissions, sin el hook de prompts; DO_NOT_TRACK=1; .codegraph/ en .gitignore; y medir una tarea real con y sin él. Nunca la instalación global, que escribe en ~/.claude/CLAUDE.md y en los ajustes de todos los proyectos.',
  'Solo se leyó: no se ejecutó nada. No se revisó el núcleo en Rust ni el servidor de telemetría, y no se reprodujeron las cifras de su benchmark.',
  'reject', '2026-12-06',
  'Confirmado por el usuario: no adoptar; registrar la evaluación. Todavía no hay un repo para probarlo. Versión 1.6.7.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'colbymchenry/codegraph')
     and revision = '2571b3d11a82e945527ae2138d3f8ffa0cd89267'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT.',
   'LICENSE'),
  ('maintenance', 'favorable', 'read',
   '2108 commits desde el 18/01/2026, 255 en los últimos 30 días y el último el 05/12/2026 (v1.6.7). Unos 1900 son del autor, con dos grafías de su nombre: depende de una sola persona.',
   'git log --since=2026-11-06 --oneline | wc -l; git shortlog -sn --all'),
  ('footprint', 'unfavorable', 'read',
   'Trae su propio Node y usa node:sqlite, con 10 dependencias de JS o wasm, sin compilar nada. En cada proyecto crea .codegraph/ y deja un proceso vigilando los archivos para mantener el grafo al día.',
   'BUNDLING.md, package.json, README.md (How It Works, Auto-Sync)'),
  ('security', 'unfavorable', 'read',
   'Las versiones salen firmadas (procedencia en npm y atestaciones SLSA). Pero el instalador escribe en Claude Code la entrada MCP, el permiso mcp__codegraph__*, un hook UserPromptSubmit (ofrecido con sí por defecto) y un bloque en CLAUDE.md; el README propone instalar con irm … | iex.',
   'src/installer/targets/claude.ts:1-11, :145-173; README.md (Verified releases, Get Started)'),
  ('privacy', 'unfavorable', 'read',
   'La telemetría está activa por defecto y envía a telemetry.getcodegraph.com datos anónimos de uso (comandos, lenguajes, agente). DO_NOT_TRACK=1 la apaga, junto con la consulta diaria de versiones a GitHub. El instalador ofrece apuntarse a una beta con el email (opcional).',
   'src/telemetry/index.ts:32, :399; src/installer/beta-signup.ts:19; TELEMETRY.md'),
  ('cost', 'unfavorable', 'claimed',
   'Gratis, pero según su propio README las sesiones terminan con un 80 % más de código recuperado ocupando el contexto que leyendo archivos (67k frente a 18k tokens en VS Code).',
   'README.md (A note on context); docs/benchmarks/residual-context-occupancy.md'),
  ('overlap', 'unfavorable', 'observed',
   'Lo que hace ya lo cubren el agente Explore, Grep y Glob, y el mapa del código que imprime el hook de inicio de sesión.',
   '.claude/agents/Explore.md; mapa del código del hook SessionStart, 06/12/2026'),
  ('fit', 'unfavorable', 'read',
   'research_lab tiene 103 archivos TS/TSX en src/, el tamaño de Gin en su benchmark (~110), donde el coste salió parejo. No indexa SQL, y las reglas viven en los 17 .sql de supabase/. Pide al agente no volver a comprobar sus resultados con grep, al revés que el método de citar ruta:línea, y su bloque en CLAUDE.md sería una segunda fuente de instrucciones. A favor: entiende las rutas del App Router de Next.js.',
   'git ls-files ''src/*.ts'' ''src/*.tsx'' | wc -l; README.md:357, tabla de lenguajes; src/mcp/server-instructions.ts:70')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'colbymchenry/codegraph') is distinct from array[8, 2, 6, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
