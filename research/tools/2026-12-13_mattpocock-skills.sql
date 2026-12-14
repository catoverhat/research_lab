-- mattpocock/skills (2026-12-13), in project HER-1: Matt Pocock's collection of 27 agent skills (a Claude Code
-- plugin), evaluated at commit dc4eb4d (after v1.3.2) for any of the user's projects (global). Read without running
-- anything: README, the plugin manifests, every skill (the issue-tracker ones only their opening sections) and its
-- scripts; compared with the user's rules and tools. Recommendation and decision (the user, the same day): partial,
-- not the plugin; diagnosing-bugs, grilling and grill-me copied from that commit into ~/.claude/skills, installed the
-- same day. First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'mattpocock/skills', 'skill', 'https://github.com/mattpocock/skills', 'MIT', 'Matt Pocock',
  'Colección de 27 skills para agentes que se instala como un solo plugin de Claude Code que se actualiza solo: entrevistas (grilling), especificaciones y tickets sobre un gestor de issues, TDD, revisión de código, modelo de dominio, prototipos, diagnóstico de errores, retrospectivas y escritura para agentes.',
  'dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'mattpocock/skills'),
  null,
  '¿Qué skills de la colección me sirven en mis proyectos, actuales o futuros?',
  'completed', 'dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf', '2026-12-13',
  'partial',
  'Nunca el plugin. Solo diagnosing-bugs (con scripts/hitl-loop.template.sh), grilling y grill-me, copiadas a mano desde el commit dc4eb4d en ~/.claude/skills, cada una con la LICENSE MIT y sin agents/openai.yaml (solo para Codex). En grilling, un cambio: busca los datos con sus propias herramientas en vez de mandar un subagente. diagnosing-bugs y grilling se activan solas con sus palabras («diagnose», «debug this», un fallo o una lentitud; «grill»); grill-me, solo con /grill-me. Una versión nueva se evalúa antes de copiarla.',
  'Se leyó en el commit dc4eb4d (posterior a v1.3.2) sin ejecutar nada: el README, los manifiestos del plugin y las 27 skills; de to-tickets, triage y wayfinder solo el comienzo, que confirma que necesitan un gestor de issues. No se ejecutó ninguna skill antes de instalarlas.',
  'partial', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: adoptar solo diagnosing-bugs y grilling, que se activen con sus palabras, y grill-me como orden; instaladas el mismo día. Quedaron fuera, aunque bien hechas, wizard, writing-for-agents y retro: solo valdrían como skills invocadas a mano. El resto choca con lo que ya hay: necesitan un gestor de issues, rompen una regla (implement hace commit, research escribe notas en el repo, domain-modeling lleva su propio glosario) o ya lo cubren CLAUDE.md, ub-mode, ponytail, Stitch o los revisores.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'mattpocock/skills')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT; cada copia lleva su LICENSE.',
   'LICENSE; .claude-plugin/plugin.json'),
  ('maintenance', 'favorable', 'observed',
   '346366 estrellas y 234 issues abiertos, con versiones y changelog (v1.3.2, del 29/10/2026), changesets, CI y 52 commits en los últimos 30 días. Pero Matt Pocock firma 553 de sus 607 commits.',
   'gh api repos/mattpocock/skills; git shortlog -sn; git rev-list desde el 13/11/2026; CHANGELOG.md; .github/workflows/check.yml'),
  ('footprint', 'unfavorable', 'read',
   'El plugin instala las 27 skills de golpe y se actualiza solo. Su skill de configuración escribe una sección «Agent skills» en el CLAUDE.md de cada repositorio, añade docs/agents/*.md y ofrece renombrar los archivos de glosario. Se puede fijar y copiar una sola skill.',
   'README.md:30-110; skills/engineering/setup-matt-pocock-skills/SKILL.md:24-80'),
  ('security', 'favorable', 'read',
   'El plugin no trae hooks ni servidores MCP; sus dos scripts de shell son plantillas que el agente adapta, y el hook de git-guardrails está fuera del plugin. Que se actualice solo hace llegar texto nuevo sin revisar; fijarlo por commit lo evita.',
   '.claude-plugin/plugin.json; skills/engineering/diagnosing-bugs/scripts/hitl-loop.template.sh; skills/engineering/wizard/template.sh; skills/misc/git-guardrails-claude-code'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría ni llamadas de red. Las skills de tickets llaman a gh issue create solo si se configura un gestor.',
   'Las 27 skills; skills/engineering/setup-matt-pocock-skills/SKILL.md:40-49'),
  ('cost', 'unfavorable', 'observed',
   'Once de las skills se activan solas y suman unos 2200 caracteres de descripciones a cada sesión de cada proyecto. Algunas pesan por uso: setup 22 KB, triage 19 KB, teach y prototype 16 KB cada una; code-review arranca dos subagentes en paralelo, research uno en segundo plano y codebase-design tres o más.',
   'Frontmatter y wc -c de las 27 skills; skills/engineering/code-review/SKILL.md; skills/engineering/research/SKILL.md; skills/engineering/codebase-design/DESIGN-IT-TWICE.md'),
  ('overlap', 'unfavorable', 'observed',
   'code-review se llama igual que la skill integrada de Claude Code y research_lab tiene sus revisores; implement se solapa con orquestar y su agente implementer; tdd con las reglas de pruebas de CLAUDE.md y ub-mode; codebase-design e improve-codebase-architecture con ub-mode y ponytail; prototype con Stitch para la interfaz; handoff con la compactación y la memoria; git-guardrails con el hook readonly-git.',
   '.claude/skills/orquestar; .claude/agents/implementer.md; .claude/hooks/readonly-git.mjs; CLAUDE.md de research_lab («Forma de trabajar»)'),
  ('fit', 'unfavorable', 'read',
   'to-spec, to-tickets, triage, wayfinder, implement-spec y el eje de especificación de code-review necesitan un gestor de issues, y el usuario planifica en docs/implementation-plan.md y en Research Lab. implement hace commit por su cuenta, contra la regla de que el agente no hace commit; research escribe notas en Markdown en el repositorio, y esa investigación va al módulo Conocimiento; domain-modeling, grill-with-docs y wait-what usan un GLOSSARY.md en la raíz y docs/adr/, distinto de docs/glossary.md. Lo que encaja: diagnosing-bugs y grilling.',
   'skills/engineering/implement/SKILL.md; skills/engineering/research/SKILL.md:1-14; skills/engineering/domain-modeling/SKILL.md:16-36; docs/architecture.md:74; CLAUDE.md de research_lab («Forma de trabajar»)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, evaluation_id, notes) values (
  (select id from public.tools where name = 'mattpocock/skills'),
  null,
  'partial', 'dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf', '2026-12-13',
  (select id from public.tool_evaluations where tool_id = (select id from public.tools where name = 'mattpocock/skills')),
  'En ~/.claude/skills: diagnosing-bugs (SKILL.md y scripts/hitl-loop.template.sh), grilling y grill-me, cada una con su LICENSE MIT, copiadas del commit dc4eb4d sin agents/openai.yaml. Un cambio en grilling: «dispatch a sub-agent with a fresh context window to find it» pasa a «look it up yourself with your own tools». diagnosing-bugs y grilling se activan con sus palabras; grill-me es manual (disable-model-invocation) y llama a grilling.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'mattpocock/skills') is distinct from array[8, 4, 4, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
