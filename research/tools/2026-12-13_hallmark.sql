-- Nutlope/hallmark (2026-12-13), in project HER-1: Together AI's design skill against the generic AI look (fifty
-- themes, a browser linter, a fresh-context reviewer, redesign and audit by name), evaluated at commit 04977e1
-- (v2.0.0; it has no releases) for any of the user's projects (global). Read without running anything: README,
-- SKILL.md, the design.md reference, the plugin manifest and its scripts; compared with the user's DESIGN.md files and
-- the Impeccable detector already in research_lab's e2e. Recommendation and decision (the user, the same day): do not
-- adopt it. First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'Nutlope/hallmark', 'skill', 'https://github.com/Nutlope/hallmark', 'MIT', 'Together AI (Nutlope)',
  'Skill de diseño para Claude Code, Codex, Cursor y OpenCode contra el aspecto genérico hecho con IA: reparte tres temas de un catálogo de cincuenta, construye la página según su función, la revisa en un navegador con sloplint y la da a revisar a un agente nuevo. Rediseña o audita una página existente solo si se nombra (/hallmark redesign o audit) y trata un design.md en la raíz como sistema fijo.',
  '04977e15f3dfd6ee4b74c887dac3eb52665d6c92', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'Nutlope/hallmark'),
  null,
  '¿Sirve para diseñar páginas sin el aspecto genérico hecho con IA, en mis proyectos actuales o futuros?',
  'completed', '04977e15f3dfd6ee4b74c887dac3eb52665d6c92', '2026-12-13',
  'reject',
  'Se leyó en el commit 04977e1 (v2.0.0) sin ejecutar nada: el README, SKILL.md, references/design-md.md, el manifiesto del plugin y sus scripts buscando llamadas de red y el hook. No se probó en una página, no se leyeron sus cincuenta temas ni sus 21 estructuras de página, y no se comparó sloplint regla por regla con las 62 del detector de Impeccable.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar ahora. Es la skill de este tipo que mejor se porta (respeta un design.md fijo y no toca un diseño existente si no se la nombra), pero solo busca el design.md en la raíz y los del usuario no están ahí, su detección se solapa con el detector de Impeccable y no hay ninguna web activa donde rinda. Para evaluarla otra vez: al hacer una web o una landing nueva; instalarla solo en ese proyecto (sin -g), con su DESIGN.md en la raíz o nombrado en la petición.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'Nutlope/hallmark')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT. Su lista de fotos apunta a imágenes de Wikimedia Commons, cada una con su licencia (CC0, dominio público, CC BY o CC BY-SA), y acredita en la página cada una que usa.',
   'LICENSE; skills/hallmark/LICENSE; README.md:110-114'),
  ('maintenance', 'favorable', 'observed',
   'Con Together AI detrás: 70038 estrellas y 90 issues abiertos. Pero un autor firma 312 de sus 349 commits, no publica versiones (solo se puede fijar por commit), avanza a rachas y no cambia desde el 11/11/2026.',
   'gh api repos/Nutlope/hallmark; git shortlog -sn; git log por meses; git tag (vacío)'),
  ('footprint', 'favorable', 'read',
   'Solo una skill: nada se ejecuta si no se invoca. Las comprobaciones en navegador necesitan puppeteer-core y Chrome. Un hook PostToolUse opcional revisa HTML, CSS y componentes al escribirlos; solo avisa, nunca bloquea.',
   '.claude-plugin/plugin.json; README.md:85-104; skills/hallmark/scripts/install-hook.mjs:9,70; skills/hallmark/scripts/lint-hook.mjs:46'),
  ('security', 'favorable', 'read',
   'Sus scripts solo llaman a la API de imágenes de Together (si hay clave) y a upload.wikimedia.org. El instalador del hook se niega a sobrescribir un settings.json que no entiende, y la skill no borra una ruta ni un árbol de componentes sin un plan aprobado. Se instala con un CLI de terceros (npx skills add) o con el marketplace de plugins, que sigue la última versión: copiarla a mano desde un commit fijado lo evita.',
   'skills/hallmark/scripts/imagegen.mjs:6,71; skills/hallmark/scripts/theme.mjs:413-415; skills/hallmark/scripts/install-hook.mjs; skills/hallmark/SKILL.md:154'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría. Las peticiones de imágenes van a Together AI solo si TOGETHER_API_KEY está definida.',
   'Búsqueda de fetch y URLs en skills/hallmark/scripts; skills/hallmark/SKILL.md:56'),
  ('cost', 'unfavorable', 'observed',
   'Cada construcción lee SKILL.md (18 KB) y sus puertas (39 KB), más un tema, una estructura de página y otras referencias según haga falta; después un segundo agente revisa el resultado y el render lo comprueba en ocho anchos. La generación de imágenes es de pago.',
   'wc -c de skills/hallmark/SKILL.md y references/*.md; README.md:13,65-72; skills/hallmark/SKILL.md:106'),
  ('overlap', 'unfavorable', 'observed',
   'El detector de Impeccable en la e2e de research_lab ya revisa el aspecto genérico hecho con IA, y Hallmark cita a Impeccable como inspiración; el DESIGN.md con Stitch fija la dirección y ui-ux-reviewer revisa. Ocupa el mismo terreno que unslop y frontend-design.',
   'research/tools/2026-12-06_impeccable-adoption.sql; research/tools/2026-12-13_unslop.sql; research/tools/2026-12-04_frontend-design.sql; README.md:106-108'),
  ('fit', 'unfavorable', 'read',
   'Trata un design.md como sistema fijo solo si está en la raíz del repositorio. El de research_lab está en docs/design/DESIGN.md y el de calfit en docs/design.md, así que no los vería, y como se activa con «construir o diseñar algo nuevo», ante una pantalla nueva repartiría tres temas. En proyectos con framework añade imports a las hojas de estilo existentes, contra el globals.css de research_lab, que solo guarda tokens. Su sitio natural, una web o una landing nueva, no está activo.',
   'skills/hallmark/SKILL.md:3,56,70,139; skills/hallmark/references/design-md.md:10,53; docs/design/DESIGN.md de research_lab; docs/design.md de calfit')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'Nutlope/hallmark') is distinct from array[8, 5, 3, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
