-- Leonxlnx/taste-skill (2026-12-13), in project HER-1: a design skill that builds company websites with its own
-- system, a kit of components, effects and backgrounds, real photographs and a browser checker with a finish gate,
-- evaluated at commit 952435f (after v2.5.1) for any of the user's projects (global). Read without running anything:
-- README, SKILL.md, install.sh, the gate script (its Stop hook) and the hosts its scripts fetch from; compared with the
-- user's DESIGN.md files and with hallmark, recorded the same day. Recommendation and decision (the user, the same
-- day): do not adopt it. First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'Leonxlnx/taste-skill', 'skill', 'https://github.com/Leonxlnx/taste-skill', 'MIT', 'Leon Lin',
  'Skill de diseño (design-taste-frontend) para construir webs de empresa «al nivel de figma.com y x.ai»: su propio sistema, un kit de componentes, efectos y fondos, fotografías reales e iconos de marca, y un comprobador en navegador con una puerta final que, mediante un hook Stop, no deja terminar al agente hasta que pasa. Se instala con npx skills, como plugin de Claude Code o con install.sh.',
  '952435f63acece7d2fcb4b4d3c1786c1c43603e0', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'Leonxlnx/taste-skill'),
  null,
  '¿Sirve para construir páginas sin el aspecto genérico hecho con IA, en mis proyectos actuales o futuros?',
  'completed', '952435f63acece7d2fcb4b4d3c1786c1c43603e0', '2026-12-13',
  'reject',
  'Se leyó en el commit 952435f (posterior a v2.5.1) sin ejecutar nada: el README, SKILL.md, install.sh, el modo hook de gate.mjs y los dominios que contactan sus scripts. No se ejecutó, no se revisaron sus 37 MB de recursos y no se comprobó si las páginas que construye cargan Google Fonts para sus visitantes.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar. Se activa al pulir o revisar páginas de proyectos existentes, no busca un DESIGN.md, construye con su propio sistema y empuja fotografías y efectos que el DESIGN.md de research_lab excluye. Para una web de marketing futura, evaluar antes hallmark (research/tools/2026-12-13_hallmark.sql), que respeta un design.md fijo y no toca un diseño existente si no se la nombra.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'Leonxlnx/taste-skill')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT. Sus fotografías vienen de Wikimedia Commons, cada una con su licencia, y las acredita.',
   'LICENSE; examples/v2/CREDITS.md; README.md'),
  ('maintenance', 'favorable', 'observed',
   '128994 estrellas y 39 issues abiertos, con versiones y changelog (v2.5.1, del 07/11/2026) y CI. Pero un autor firma unos 280 de sus 328 commits.',
   'gh api repos/Leonxlnx/taste-skill; git shortlog -sn; CHANGELOG.md; .github/workflows/check-skills.yml'),
  ('footprint', 'unfavorable', 'observed',
   'La skill ocupa 39 MB (37 MB de recursos) y necesita Node 22 o posterior y Chrome o Edge, y ffmpeg de forma opcional. En un proyecto existente copia su kit en public/assets y guarda el estado de cada construcción en .taste-skill/.',
   'du -sh skills/taste-skill y assets; README.md (Install); skills/taste-skill/SKILL.md:159-163'),
  ('security', 'favorable', 'read',
   'Sin telemetría ni claves de API; sus scripts solo descargan de Wikimedia, jsDelivr, Google Fonts, picsum.photos y GitHub. Declara su propio hook Stop, que no deja terminar al agente mientras hay una construcción abierta hasta que pasan las comprobaciones o se agotan sus rondas: es control, no riesgo, pero conviene saberlo.',
   'Búsqueda de fetch y URLs en skills/taste-skill/scripts; skills/taste-skill/SKILL.md:14-20; skills/taste-skill/scripts/gate.mjs:11-22,71,111'),
  ('privacy', 'favorable', 'read',
   'No envía nada del usuario ni de su código; la red solo se usa para traer fotografías, iconos y fuentes.',
   'README.md (Install); búsqueda de fetch en skills/taste-skill/scripts'),
  ('cost', 'unfavorable', 'observed',
   'Su descripción ocupa unos 940 caracteres en cada sesión. Una construcción lee SKILL.md (31 KB) y cinco referencias enteras antes de la primera página, más otras según haga falta, y el hook Stop mantiene al agente en rondas de comprobación en navegador.',
   'skills/taste-skill/SKILL.md:3-13,155; wc -c de SKILL.md; skills/taste-skill/scripts/gate.mjs'),
  ('overlap', 'unfavorable', 'observed',
   'Ocupa el mismo terreno que unslop, hallmark y frontend-design, ya registradas; el detector de Impeccable en la e2e de research_lab, el DESIGN.md con Stitch y ui-ux-reviewer cubren el resto.',
   'research/tools/2026-12-13_unslop.sql; research/tools/2026-12-13_hallmark.sql; research/tools/2026-12-04_frontend-design.sql; research/tools/2026-12-06_impeccable-adoption.sql'),
  ('fit', 'unfavorable', 'read',
   'No menciona un DESIGN.md. En un proyecto existente construye con los tokens y las clases de su propio sistema, contra el globals.css de research_lab, que solo guarda tokens. Se activa al «construir, diseñar, rediseñar, reestilizar, pulir o revisar» cualquier web, también dentro de un proyecto Next.js o Tailwind existente. Empuja fotografías reales y momentos repartidos, y el DESIGN.md de research_lab excluye degradados decorativos, ilustraciones y fotos de stock. Ninguna web de marketing del usuario está activa.',
   'skills/taste-skill/SKILL.md:3-13,159-163; docs/design/DESIGN.md:207 de research_lab; CLAUDE.md de research_lab («Frontend»)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'Leonxlnx/taste-skill') is distinct from array[8, 4, 4, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
