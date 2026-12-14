-- heydamir/unslop (2026-12-13), in project HER-1: a Claude Code skill (plugin) that audits a screen for the generic
-- AI look and redesigns it in nine passes, evaluated at commit 896748a (it has no releases) for any of the user's
-- projects (global). Read without running anything: README, SKILL.md, the plugin manifests and its three scripts;
-- compared with the user's rule that every project has a DESIGN.md and with the Impeccable detector already in
-- research_lab's e2e. Recommendation and decision (the user, the same day): do not adopt it. First evaluation of this
-- tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'heydamir/unslop', 'skill', 'https://github.com/heydamir/unslop', 'CC-BY-4.0', 'Damir Sokolovsky',
  'Skill para Claude Code, Codex y Antigravity que busca en una pantalla las señales del aspecto genérico hecho con IA (degradados morados, brillos, emojis, textos que gritan, espaciado irregular), fija una dirección y la rediseña en nueve pasadas. Puede guardar una web en vivo, generar una imagen para el hero con un servicio de imágenes y grabar un vídeo del antes y el después. Se instala como plugin solo con la skill.',
  '896748a3220f50b16070b065941d9abba9e9b4f3', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'heydamir/unslop'),
  null,
  '¿Sirve para quitar a mis interfaces el aspecto genérico hecho con IA, en mis proyectos actuales o futuros?',
  'completed', '896748a3220f50b16070b065941d9abba9e9b4f3', '2026-12-13',
  'reject',
  'Se leyó en el commit 896748a sin ejecutar nada: el README, SKILL.md, references/signs.md por encima, los manifiestos del plugin y sus tres scripts. No se probó la skill en una pantalla ni se leyeron enteras sus referencias tokens.md y visuals.md.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar. Fija ella misma la dirección visual, y en cada proyecto la fija su DESIGN.md (decidido por el usuario el 04/12/2026); la detección del aspecto genérico ya la hace el detector de Impeccable en la e2e de research_lab. En los repositorios con interfaz y sin DESIGN.md, lo primero es su DESIGN.md.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'heydamir/unslop')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'CC-BY-4.0: se puede usar, cambiar y compartir, también con fines comerciales, citando al autor y enlazando el repositorio. Sus vídeos llevan el crédito «unslop by @heydamir».',
   'LICENSE; README.md:94-96; skills/unslop/SKILL.md:13,209'),
  ('maintenance', 'favorable', 'observed',
   '29877 estrellas y 17 issues abiertos. Pero tiene 6 semanas, el autor firma 34 de sus 61 commits y no publica versiones, así que solo se puede fijar por commit.',
   'gh api repos/heydamir/unslop; git shortlog -sn; git tag (vacío)'),
  ('footprint', 'favorable', 'observed',
   'El plugin es solo la skill: sin hooks, servidor MCP ni comandos. SKILL.md de 32 KB y 45 KB de referencias que lee durante una pasada; 1,6 MB en total, sobre todo imágenes de referencia. Guardar una web y el vídeo necesitan Playwright y ffmpeg.',
   '.claude-plugin/plugin.json; .claude-plugin/marketplace.json; árbol del repositorio en 896748a; README.md:59-66'),
  ('security', 'favorable', 'read',
   'Sus scripts solo piden la URL que se les da y sus hojas de estilo; el del vídeo sirve la página en 127.0.0.1, llama a ffmpeg sin shell y borra solo su carpeta temporal .story-frames, y story-path.mjs impide salir de la carpeta. Instalado desde el marketplace sigue la última versión del repositorio: copiarlo a mano desde un commit fijado lo evita.',
   'skills/unslop/scripts/snapshot.mjs:93-157,228; skills/unslop/scripts/story.mjs:38,405-412,498-511; skills/unslop/scripts/story-path.mjs; README.md:33'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría ni llamadas de red aparte de la URL que se analiza. Genera imágenes solo con un servicio que conecte el usuario, y pregunta antes de cada generación de pago.',
   'Búsqueda de fetch, http y child_process en skills/unslop/scripts; README.md:85'),
  ('cost', 'favorable', 'observed',
   'Gratis. Unos 700 caracteres de descripción en cada sesión; cada pasada lee unos 77 KB de instrucciones. Las imágenes generadas cuestan según el servicio, con confirmación previa.',
   'skills/unslop/SKILL.md:1-9; wc -c de SKILL.md y references/*.md'),
  ('overlap', 'unfavorable', 'observed',
   'research_lab ya tiene su DESIGN.md (hecho con Stitch), el detector de Impeccable en la e2e (62 reglas fijas del aspecto genérico hecho con IA) y el agente ui-ux-reviewer. Ocupa el mismo terreno que frontend-design (rechazada el 04/12/2026) y que la skill de Impeccable (solo se adoptó su detector).',
   'docs/design/DESIGN.md; research/tools/2026-12-06_impeccable.sql; research/tools/2026-12-06_impeccable-adoption.sql; research/tools/2026-12-04_frontend-design.sql; skills/unslop/references/signs.md'),
  ('fit', 'unfavorable', 'read',
   'No busca el DESIGN.md ni el sistema de diseño del proyecto: ante una pantalla muy genérica fija su propia dirección, saca los colores de sus propios tokens y puede cambiar la tipografía; además fija reglas (pesos 400 a 500, sin cursiva, sin punto final) que pueden contradecir un DESIGN.md. Solo conserva la marca existente en una pantalla casi diseñada. Su descripción se activa con «pulir, limpiar o rediseñar una pantalla», así que entraría en trabajo de interfaz normal. Choca con la regla del usuario (04/12/2026): cada proyecto tiene su DESIGN.md y las herramientas de diseño lo siguen.',
   'skills/unslop/SKILL.md:3,42,54-66,80,117-123; research/tools/2026-12-04_frontend-design.sql:26')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'heydamir/unslop') is distinct from array[8, 6, 2, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
