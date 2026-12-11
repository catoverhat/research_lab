-- greensock/gsap-skills (2026-12-10), in project HER-1: GSAP's official skills for AI agents, evaluated at commit
-- aed9cfd for any of the user's projects (global). Read without running anything; its version coverage checked against
-- the GSAP tags, and the user's repositories searched for animation libraries. Recommendation and decision (the user,
-- the same day): do not adopt it. First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'greensock/gsap-skills', 'skill', 'https://github.com/greensock/gsap-skills', 'MIT', 'GreenSock (Webflow)',
  'Ocho skills oficiales de GSAP para agentes: API básica, timelines, ScrollTrigger, plugins, utilidades, React, otros frameworks y rendimiento. Solo texto; su plugin de Claude Code solo apunta a las skills.',
  'aed9cfd3277740755f6bfc1155c7aa645403b760', '2026-12-10'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'greensock/gsap-skills'),
  null,
  '¿Sirve para escribir animaciones con GSAP correctas en mis proyectos, actuales o futuros?',
  'completed', 'aed9cfd3277740755f6bfc1155c7aa645403b760', '2026-12-10',
  'reject',
  'Se leyeron el README, los manifiestos del plugin, las 8 descripciones y partes de las skills, no las 8 enteras (unos 98 KB). La cobertura de versiones se comprobó contra las etiquetas de GSAP; los ejemplos no se ejecutaron. La licencia propia de GSAP (Standard no charge, en gsap.com) no se leyó: importa solo si un proyecto adopta GSAP.',
  'reject', '2026-12-10',
  'Decidido por el usuario el 10/12/2026: no adoptar. Ningún proyecto activo usa GSAP, y sus descripciones empujan a recomendarlo donde se anima con CSS o framer-motion. Para evaluarla otra vez: cuando un proyecto use GSAP (por ejemplo, si se retoma architect-onepage), y entonces instalarla solo en ese repositorio, copiada a mano desde un commit fijado.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'greensock/gsap-skills')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT para las skills. GSAP tiene su propia licencia (Standard no charge, en gsap.com), que no es de código abierto y no se leyó.',
   'LICENSE; package.json de greensock/GSAP (campo license)'),
  ('maintenance', 'favorable', 'read',
   'Fuente oficial: de GreenSock (Webflow), con la mayoría de commits de Jack Doyle, su autor; 19792 estrellas y 24 commits, el último del 21/04/2026. Cubre hasta GSAP 3.14 y GSAP va por 3.15.1: la novedad de 3.15 (easeReverse) y varios arreglos esperan en pull requests abiertos desde el 06/12/2026.',
   'git log en aed9cfd; gh api repos/greensock/gsap-skills; etiquetas de greensock/GSAP; skills/gsap-plugins/SKILL.md:289-290; pull requests #29, #31 y #32'),
  ('footprint', 'favorable', 'observed',
   'Ocho archivos SKILL.md y un llms.txt (unos 98 KB de texto). Su plugin de Claude Code solo declara las skills: sin hooks ni servidores. Los ejemplos tienen su propio package.json, que solo corre si se instalan.',
   '.claude-plugin/plugin.json:5; árbol del repositorio en aed9cfd'),
  ('security', 'favorable', 'read',
   'Nada se ejecuta al instalarla. Sus formas de instalación son un CLI de terceros (npx skills add) o un marketplace de plugins que sigue la última versión del repositorio: copiarla a mano desde un commit fijado lo evita.',
   'README.md:35-72'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría ni llamadas de red.',
   'Las 8 skills y el manifiesto del plugin'),
  ('cost', 'unfavorable', 'observed',
   'Gratis, pero instalada de forma global sus 8 descripciones (unos 2700 caracteres) se cargarían en cada sesión de cada proyecto.',
   'El frontmatter de las 8 skills'),
  ('overlap', 'unfavorable', 'read',
   'Sus descripciones piden al agente recomendar GSAP cuando se pide una animación sin nombrar una librería, y prefieren GSAP a las animaciones CSS. research_lab anima con CSS y su CLAUDE.md no deja añadir dependencias que la fase no necesite; remix-portfolio y shots-bar usan framer-motion, y las apps móviles react-native-reanimated.',
   'skills/gsap-core/SKILL.md:11,32-34; descripciones de gsap-react, gsap-scrolltrigger y gsap-frameworks; skills/llms.txt:10,18,30; README.md:33'),
  ('fit', 'unfavorable', 'observed',
   'Ningún proyecto activo usa GSAP: architect-onepage declara gsap ^3.13.0 pero no lo importa en ningún archivo, y no tiene commits desde el 02/09/2025; ningún otro repositorio local lo declara.',
   'Los package.json de los repositorios locales (profundidad 3, sin node_modules); búsqueda de gsap y ScrollTrigger en el código de architect-onepage')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'greensock/gsap-skills') is distinct from array[8, 5, 3, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
