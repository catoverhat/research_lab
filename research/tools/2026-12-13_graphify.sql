-- Graphify-Labs/graphify (2026-12-13), in project HER-1: a CLI, skill and Claude Code plugin that turns a project into a
-- knowledge graph (tree-sitter) the agent queries instead of grepping, evaluated at commit 27692dd (one after v0.9.130)
-- for any of the user's projects (global). Read without running anything: README, BENCHMARKS.md, the plugin (hooks, MCP),
-- the installer for Claude Code, the hook guard, the SQL extractor and the network calls; compared with the codegraph
-- evaluation of 2026-12-06 and the size of the user's repositories. Recommendation and decision (the user, the same
-- day): do not adopt it. First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'Graphify-Labs/graphify', 'cli', 'https://github.com/Graphify-Labs/graphify', 'Apache-2.0', 'Graphify Labs (Safi Shamsi)',
  'Paquete de Python (graphifyy) con una skill /graphify para más de 20 agentes: convierte un proyecto (código con tree-sitter, y docs, PDF, imágenes o vídeo con un modelo) en un grafo de conocimiento (graphify-out/graph.json, GRAPH_REPORT.md, graph.html) que el agente consulta con graphify query, path y explain en vez de buscar con grep. Tiene servidor MCP local, plugin de Claude Code y una versión de pago alojada.',
  '27692ddcecec0e183315329e8f418a7c1ff62244', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'Graphify-Labs/graphify'),
  null,
  '¿Le ahorra trabajo o tokens al agente para entender el código de mis proyectos, actuales o futuros?',
  'completed', '27692ddcecec0e183315329e8f418a7c1ff62244', '2026-12-13',
  'reject',
  'Se leyó en el commit 27692dd (uno después de v0.9.130) sin ejecutar nada: el README, BENCHMARKS.md, el plugin (hooks y MCP), el instalador para Claude Code, el hook guard, el extractor de SQL y las llamadas de red. No se leyó entera la skill (52 KB) ni se reprodujo su benchmark.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar, por lo mismo que codegraph (06/12/2026): research_lab es pequeño para que un grafo compense, y lo cubren el agente Explore, Grep, Glob y el mapa del código de ponytail. Si vuelve un repositorio grande (shots-bar u otra app), es mejor candidata que codegraph: sin telemetría, plugin con la versión fijada y lee SQL. Para evaluarla otra vez: instalarla solo en ese repositorio (graphify install --project, versión fijada, --code-only) y medir una tarea real con y sin ella.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'Graphify-Labs/graphify')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache-2.0 desde el 22/07/2026; las partes aportadas antes con licencia MIT siguen siendo MIT.',
   'LICENSE; LICENSE-MIT; NOTICE; git log -- LICENSE'),
  ('maintenance', 'favorable', 'observed',
   'Muy activa y con empresa detrás (Y Combinator S26): 160619 estrellas, 411 autores en seis meses (el primero con el 27 % de los commits), 495 commits y 20 versiones en los últimos 30 días. Pero no ha llegado a la 1.0, tiene 8 meses y 1946 issues abiertos.',
   'gh api repos/Graphify-Labs/graphify; git shortlog y git rev-list desde el 13/06/2026; etiquetas del último mes; README.md:30'),
  ('footprint', 'unfavorable', 'read',
   'Necesita Python 3.11.5 a 3.14 y uv o pipx (uv no está instalado), con 31 dependencias, 30 de ellas gramáticas de tree-sitter. Instalada de forma global copia una skill de 52 KB a ~/.claude/skills y añade un bloque a ~/.claude/CLAUDE.md; la configuración siempre activa añade hooks que arrancan Python en cada llamada a Bash, Grep, Read y Glob (unos 170 ms en caliente, según su propia medida), más de 5000 llamadas en las 15 sesiones de research_lab.',
   'pyproject.toml; graphify/install.py:543-553,570-623,1067-1124; hooks/hooks.json; transcripciones de research_lab'),
  ('security', 'favorable', 'read',
   'El plugin fija la versión exacta (graphifyy==0.9.130) en sus hooks y en su servidor MCP. Los hooks solo añaden una nota al contexto (como mucho 5 por sesión); el modo estricto es opcional y bloquea una sola lectura por sesión; nunca aprueba nada. El desinstalador quita solo sus propias entradas de settings.json.',
   'hooks/hooks.json; .claude-plugin/plugin.json; graphify/cli.py:30-122; graphify/install.py:624-688'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría en el código. El código se analiza en local; docs, PDF e imágenes van al modelo del asistente o a la API cuya clave detecta, y dice cuál. Guarda las preguntas en ~/.cache/graphify-queries.log (se apaga con GRAPHIFY_QUERY_LOG_DISABLE=1); graph.html carga vis-network desde unpkg, y el CLI imprime enlaces de registro tras una ejecución.',
   'Búsqueda de urllib, requests, httpx y URLs en graphify/; README.md:555-562; graphify/cli.py:233-237'),
  ('cost', 'unfavorable', 'observed',
   'Gratis, pero la skill ocupa 52 KB (unos 13000 tokens) cada vez que se invoca, y su descripción pide usarla para cualquier pregunta sobre un código. Según su propio benchmark, en un repositorio de un millón de líneas gasta unos 140000 tokens por pregunta para un 82 % de cobertura frente al 70,8 % de grep y read (n=6).',
   'skills/graphify/SKILL.md:1-4 (tamaño y descripción); BENCHMARKS.md:143-150'),
  ('overlap', 'unfavorable', 'observed',
   'Hace el mismo trabajo que codegraph, evaluado y rechazado el 06/12/2026, y lo cubren el agente Explore, Grep, Glob y el mapa del código que imprime al inicio de sesión el hook de ponytail.',
   'research/tools/2026-12-06_codegraph.sql; .claude/agents/Explore.md; ~/.claude/plugins/cache/ponytail/ponytail/5.3.2/hooks/ponytail-map.js'),
  ('fit', 'unfavorable', 'observed',
   'research_lab tiene 159 archivos TS/TSX, 23 migraciones y 12 tests SQL; su benchmark ganaba en un repositorio de un millón de líneas. A favor frente a codegraph: lee SQL (tablas, claves foráneas, funciones y triggers). El repositorio más grande del usuario, shots-bar (1027 archivos de código), no tiene commits desde el 03/10/2026.',
   'git ls-files de research_lab; graphify/extractors/sql.py; recuento de archivos de código de los repositorios locales')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'Graphify-Labs/graphify') is distinct from array[8, 4, 4, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
