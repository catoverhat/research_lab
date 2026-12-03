-- First real cases of the tools module (docs/database-design.md): the project, the research_lab
-- repository, five tools, the Claude-BugHunter evaluation with its 9 checks, and four adoptions.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each insert checks how many rows it wrote; any mismatch aborts all.

insert into public.research_projects (title, module, status, objective, scope) values (
  'Validación de herramientas', 'tools', 'active',
  'Decidir con evidencia si una herramienta o dependencia conviene frente a lo que ya uso, y dónde: de forma global o en un repositorio.',
  'Cualquier dependencia: repos, paquetes npm, librerías, apps, servicios, skills, plugins, servidores MCP, agentes y acciones de GitHub. En mis repositorios y en mi entorno global de Claude Code (~/.claude), en Windows.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'project: % rows', n; end if;

insert into public.workspaces (name, repo_url, stack) values (
  'research_lab', 'https://github.com/catoverhat/research_lab',
  'Next.js 16.4.6 (App Router), React 19.3.1, TypeScript 7.0.2, Tailwind CSS 4.3.5, Supabase (Postgres 17, Auth, Storage; CLI 3.4.0), pnpm 12.23.0, Vercel Hobby. Windows 11 con PowerShell 5.1 y Git Bash.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'workspace: % rows', n; end if;

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values
  ('elementalsouls/Claude-BugHunter', 'plugin', 'https://github.com/elementalsouls/Claude-BugHunter',
   'MIT (código) y CC BY 4.0 (contenido)', 'Sachin Sharma', null),
  ('vercel-labs/agent-skills', 'skill', 'https://github.com/vercel-labs/agent-skills',
   'MIT', 'Vercel',
   'Pendiente: la evaluación del 2026-11-27 no quedó registrada. Se copiaron react-best-practices y web-design-guidelines (1c2a0c0; ver .claude/skills/NOTICE.md).'),
  ('unclebob/ub-mode', 'skill', 'https://github.com/unclebob/ub-mode',
   null, 'unclebob',
   'Pendiente: la evaluación del 2026-11-27 no quedó registrada. Sus principios se copiaron a AGENTS.md, «Forma de trabajar» (f0a4585).'),
  ('thedotmack/claude-mem', 'plugin', 'https://github.com/thedotmack/claude-mem',
   null, 'thedotmack',
   'Pendiente: la evaluación del 2026-11-27 no quedó registrada. No se adoptó: lo que aportaba se cubrió con «Avisos de herramientas» en AGENTS.md (86ef8e4).'),
  ('security-review', 'skill', null, null, 'Anthropic', 'Incluida en Claude Code.');
get diagnostics n = row_count; if n <> 5 then raise exception 'tools: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where title = 'Validación de herramientas' and module = 'tools'),
  (select id from public.tools where name = 'elementalsouls/Claude-BugHunter'),
  null,
  '¿Se puede usar de forma global en todos mis proyectos?',
  'completed', 'd7fd6ce39697d6b7f1c2aa777eb3d732e3908be4', '2026-12-02',
  'reject',
  'Si algún día se hacen pruebas de seguridad autorizadas: instalarlo como plugin solo en una carpeta dedicada (no a nivel de usuario), fijado a un commit, y usar /autopilot y el motor cbh solo en una máquina virtual o un contenedor.',
  'De las 85 skills solo se leyeron las descripciones; además, los instaladores, el servidor MCP, el motor y una búsqueda de patrones sospechosos en todo el repo. No se ejecutó nada.',
  'reject', '2026-12-02',
  'Confirmado por el usuario: no instalarlo; la información basta.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence, related_tool_id)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'elementalsouls/Claude-BugHunter')
     and revision = 'd7fd6ce39697d6b7f1c2aa777eb3d732e3908be4'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence,
  (select id from public.tools where name = v.related)
from (values
  ('license', 'favorable', 'read',
   'Código con licencia MIT y contenido de las skills con CC BY 4.0.',
   'LICENSE, LICENSE-CONTENT, NOTICE:3-4', null),
  ('maintenance', 'favorable', 'read',
   'Activo: 425 commits desde el 2026-05-05, con CI y tests. 233 commits son del autor principal y 112 de un bot. Cambia a diario: conviene fijar un commit.',
   'git log; git shortlog -sn HEAD', null),
  ('footprint', 'unfavorable', 'read',
   'El instalador copia 85 skills y 16 comandos a ~/.claude, siempre de forma global (no tiene opción de proyecto), y añade al perfil de PowerShell una línea que carga hunt.ps1 en cada terminal (se evita con -NoProfile).',
   'scripts/install.ps1:286, scripts/install.ps1:289-304, scripts/install.ps1:311-339', null),
  ('security', 'unfavorable', 'read',
   'El motor del modo autónomo (/autopilot, cbh) lanza claude -p con --permission-mode bypassPermissions y permite Bash(python3:*) mientras procesa respuestas de servidores ajenos.',
   'engine/agent.py:21, engine/agent.py:28-34', null),
  ('security', 'unfavorable', 'inferred',
   'En ese modo, una inyección de prompt en una página atacada podría ejecutar código en la máquina: --allowedTools solo evita las preguntas, no limita las herramientas.',
   null, null),
  ('privacy', 'favorable', 'read',
   'El instalador no hace llamadas de red. El servidor MCP de HackerOne es opcional y llama a hackerone.com y api.hackerone.com con el token del usuario, si se le da; su URL de GraphQL viene de otro módulo, que no se revisó.',
   'scripts/install.ps1; mcp/hackerone/server.py:44, :49, :84', null),
  ('cost', 'unfavorable', 'read',
   '85 skills cuyas descripciones suman 52,434 caracteres y se listan en cada sesión de cada proyecto; el contenido completo pesa 1.7 MB.',
   'skills/*/SKILL.md: grep -m1 ''^description:'' | wc -c = 52434; cat | wc -c = 1697472', null),
  ('overlap', 'unfavorable', 'observed',
   'Para revisar la seguridad de una app propia ya existe /security-review en Claude Code.',
   'Lista de skills de la sesión de Claude Code del 2026-12-02', 'security-review'),
  ('fit', 'unfavorable', 'inferred',
   'Es un kit ofensivo para auditar webs ajenas con autorización, no para desarrollar. Por sus descripciones, varias skills se activarían solas en research_lab: hunt-nextjs (Next.js), hunt-jwt-crypto (JWT, que usa Supabase Auth) y hunt-spa-api (React).',
   'skills/hunt-nextjs/SKILL.md:3, skills/hunt-jwt-crypto/SKILL.md:3, skills/hunt-spa-api/SKILL.md:3', null)
) as v(criterion, result, basis, statement, evidence, related);
get diagnostics n = row_count; if n <> 9 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes)
select (select id from public.tools where name = v.tool),
       (select id from public.workspaces where name = v.workspace),
       v.extent, v.version, v.adopted_on::date, v.notes
from (values
  ('vercel-labs/agent-skills', 'research_lab', 'partial', '5a37a6329fbad3666c3207392a6a7c0110e92efb', '2026-11-27',
   'react-best-practices y web-design-guidelines, sin el AGENTS.md compilado.'),
  ('unclebob/ub-mode', 'research_lab', 'partial', null, '2026-11-27',
   'Principios copiados a AGENTS.md («Forma de trabajar»).'),
  ('unclebob/ub-mode', null, 'full', null, null,
   'Skill instalada en ~/.claude/skills/ub-mode. Pendiente: fecha y commit.'),
  ('security-review', null, 'full', null, null, 'Incluida en Claude Code.')
) as v(tool, workspace, extent, version, adopted_on, notes);
get diagnostics n = row_count; if n <> 4 then raise exception 'adoptions: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'elementalsouls/Claude-BugHunter') is distinct from array[9, 3, 6, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory
    where tool_name in ('vercel-labs/agent-skills', 'unclebob/ub-mode', 'security-review')) <> 4 then
  raise exception 'inventory does not have 4 rows';
end if;
