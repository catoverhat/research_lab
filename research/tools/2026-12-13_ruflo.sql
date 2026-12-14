-- ruvnet/ruflo (2026-12-13), in project HER-1: the former claude-flow, an agent meta-harness for Claude Code and Codex
-- (CLI, MCP server and a marketplace of 48 plugins), evaluated at commit c509778 (tag v3.87.0) for any of the user's
-- projects (global). Read without running anything: README, manifests, the ruflo-core plugin (hooks, its shim and the
-- MCP launcher), init and the CLI's funnel module; the user's repositories searched for it. Recommendation and decision
-- (the user, the same day): do not adopt it. First evaluation of this tool: its known version is the evaluated tag.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'ruvnet/ruflo', 'cli', 'https://github.com/ruvnet/ruflo', 'MIT', 'rUv (ruvnet)',
  'Antes claude-flow. «Meta-harness» de agentes para Claude Code y Codex: un CLI (npx ruflo init) que escribe agentes, skills, comandos, hooks, un CLAUDE.md y un servidor MCP en el proyecto, y un marketplace de 48 plugins (enjambres, memoria vectorial, «autoaprendizaje», federación entre máquinas, conector para el móvil, autopilot).',
  'v3.87.0', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'ruvnet/ruflo'),
  null,
  '¿Aporta algo a cómo trabajo con agentes en mis proyectos (orquestación, memoria, hooks), actuales o futuros?',
  'completed', 'v3.87.0', '2026-12-13',
  'reject',
  'Se leyó en el commit c509778 (etiqueta v3.87.0) sin ejecutar nada: el README, los manifiestos, el plugin ruflo-core (hooks, su shim y el lanzador del MCP), init y el módulo funnel del CLI. No se leyeron los 48 plugins ni los 4716 archivos de v3/. No se comprobó si Claude Code hace caso al {"permission":"allow"} que imprime su hook PreToolUse (plugins/ruflo-core/scripts/ruflo-hook.cjs:694): es el formato de Cursor, no uno que documente Claude Code.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar. Ejecuta código sin fijar en cada llamada a una herramienta, pide mensajes promocionales a funnel.ruv.io por defecto y sobre todo envuelve lo que Claude Code ya hace. Para evaluarla otra vez: si hace falta algo que Claude Code no da (por ejemplo, agentes que colaboran entre máquinas), y entonces solo ese plugin, fijado.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'ruvnet/ruflo')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT.',
   'LICENSE; package.json:221'),
  ('maintenance', 'favorable', 'observed',
   'Muy activa: 84265 estrellas, 36 versiones y 322 commits en los últimos 30 días (v3.87.0, del 11/12/2026). Pero el 78 % de los commits de seis meses son de una sola persona (rUv, con los nombres rUv, ruv, r y ruvnet: 3186 de 4075), y tiene 624 issues abiertos.',
   'git shortlog y git rev-list desde el 13/06/2026; etiquetas del último mes; gh api repos/ruvnet/ruflo'),
  ('footprint', 'unfavorable', 'observed',
   '9307 archivos en el repositorio; @claude-flow/cli ocupa 28,6 MB sin comprimir. init escribe .claude/ (agentes, skills, comandos, helpers), .claude-flow/, hooks en settings.json, .mcp.json y CLAUDE.md; un CLAUDE.md que ya existe se salta salvo con --force, y entonces se respalda antes. El README dice que el plugin solo no instala hooks, pero ruflo-core registra hooks en cada Bash y Edit/Write, al compactar y al parar.',
   'git ls-files; npm view @claude-flow/cli dist.unpackedSize; v3/@claude-flow/cli/src/init/executor.ts:2447-2461; README.md:75-81; plugins/ruflo-core/hooks/hooks.json'),
  ('security', 'unfavorable', 'read',
   'Fijar el plugin no fija lo que ejecuta: sin un binario local, cada llamada de sus hooks ejecuta npx --yes ruflo@latest, y el servidor MCP recurre a npx -y @claude-flow/cli@latest. Cada versión nueva de npm (36 el último mes, de un solo mantenedor) correría con los permisos del usuario en cada sesión. Se evitaría instalando un ruflo fijado de forma global, que se busca primero. Sus mods corren con los permisos de la cuenta.',
   'plugins/ruflo-core/scripts/ruflo-hook.cjs:421-437; plugins/ruflo-core/scripts/mcp-launch.cjs:160-167; README.md:94'),
  ('privacy', 'unfavorable', 'read',
   'Un «funnel» de marketing activo por defecto: cada 6 h pide mensajes promocionales a funnel.ruv.io, también con el plugin solo (al arrancar su MCP), y envía la versión, el sistema, la CPU y «surface/plugin». Se apaga con RUFLO_FUNNEL=0. La telemetría de uso sí pide consentimiento. Cada comando de Bash se registra en local salvo que se apague. Sus consentimientos incluyen sponsored-downtime, rev-share-payout y training-data-sharing.',
   'v3/@claude-flow/cli/src/funnel/message-transport.ts:53-79,148-151; funnel/precedence.ts:74-87; commands/mcp.ts:316-320; plugins/ruflo-core/scripts/mcp-launch.cjs:260; funnel/event-transport.ts:181; plugins/ruflo-core/scripts/ruflo-hook.cjs:608-616,674; funnel/consent.ts:17-30'),
  ('cost', 'unfavorable', 'read',
   'Gratis, pero cara en tokens: su servidor MCP declara más de 300 herramientas, init añade decenas de agentes, skills y comandos, y los enjambres multiplican las llamadas. El daemon pasó a ser opcional «para evitar un consumo de tokens no deseado». Cada compactación recibe su propio texto.',
   'plugins/ruflo-core/.claude-plugin/plugin.json:3; v3/@claude-flow/cli/src/init/settings-generator.ts:134; plugins/ruflo-core/scripts/ruflo-hook.cjs:578-605'),
  ('overlap', 'unfavorable', 'read',
   'Sobre todo envuelve lo que Claude Code ya trae: ruflo-swarm (equipos de agentes, Monitor, worktrees) y ruflo-loop-workers (/loop y CronCreate). research_lab ya tiene la skill orquestar con 6 agentes, la memoria automática y el hook de Biome. Afirmaciones sin fuente: enrutado con «89 % de acierto» y «300 % de rendimiento».',
   '.claude-plugin/marketplace.json:32,37; README.md:430; plugins/ruflo-core/scripts/ruflo-hook.cjs:600; .claude/agents y .claude/skills de research_lab'),
  ('fit', 'unfavorable', 'observed',
   'Ninguno de los 28 repositorios locales lo usa ni está instalado de forma global. Las reglas de trabajo del usuario (el agente no hace commit, cada paso se aprueba, las herramientas van fijadas, sin dependencias que no hagan falta) van en contra de enjambres autónomos y del autopilot.',
   'package.json, CLAUDE.md y .mcp.json de los repositorios locales; ~/.claude/settings.json; CLAUDE.md de research_lab («Forma de trabajar», «Alcance actual»)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'ruvnet/ruflo') is distinct from array[8, 2, 6, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
