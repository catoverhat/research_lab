-- Evaluation of pbakaus/impeccable (2026-12-06), in project HER-1: one evaluation for research_lab
-- (only the detector) and one global, for the user's other repos with UI. Plus the result of the
-- one-off detector scan, as a finding of the research_lab evaluation. Not installed, so no adoption.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'pbakaus/impeccable', 'skill', 'https://github.com/pbakaus/impeccable', 'Apache-2.0', 'Paul Bakaus',
  'Skill de diseño para agentes, con 24 comandos (critique, audit, polish, harden, bolder…), hooks para Claude Code y otros, y un detector de 62 reglas fijas, sin LLM, del aspecto genérico de las interfaces hechas con IA. El detector también va por línea de comandos (npx impeccable detect) y en la CI (SARIF).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values
  ((select id from public.research_projects where key = 'HER-1' and module = 'tools'),
   (select id from public.tools where name = 'pbakaus/impeccable'),
   (select id from public.workspaces where name = 'research_lab'),
   '¿Qué aporta a research_lab?',
   'completed', '2c8eadfe116fd49e53ac8bc7e0b90495758335e5', '2026-12-06',
   'partial',
   'Solo el detector por línea de comandos, con la versión fija (npx impeccable@4.13.3 detect) y DO_NOT_TRACK=1; ni la skill ni los hooks. Pendiente: decidir si va a la CI, a la vista de la prueba del 06/12/2026 (ver el hallazgo).',
   'No se leyó el motor en Rust (crates/), la extensión del navegador ni el modo live. El detector se ejecutó una vez, en local, en 9 pantallas.',
   'partial', '2026-12-06',
   'Confirmado por el usuario: no adoptar la skill ni los hooks en research_lab, y probar el detector una vez. Versión 4.13.3 (motor 0.1.35).'),
  ((select id from public.research_projects where key = 'HER-1' and module = 'tools'),
   (select id from public.tools where name = 'pbakaus/impeccable'),
   null,
   '¿Sirve en mis otros repos con interfaz (un proyecto nuevo, calfit)?',
   'completed', '2c8eadfe116fd49e53ac8bc7e0b90495758335e5', '2026-12-06',
   'adopt_with_conditions',
   'Cuando haya trabajo de interfaz en un repo: copia manual o submódulo con la versión fija, solo por comando (disable-model-invocation: true, como diagram-design), sin hooks y con DO_NOT_TRACK=1. El repo debe tener antes su DESIGN.md.',
   'No se leyó el motor en Rust (crates/), la extensión del navegador ni el modo live. No se probó en ningún repo fuera de research_lab.',
   'adopt_with_conditions', '2026-12-06',
   'Confirmado por el usuario («parece lo de verdad para UI/UX»). Aún no está instalado en ningún repo. Versión 4.13.3 (motor 0.1.35).');
get diagnostics n = row_count; if n <> 2 then raise exception 'evaluations: % rows', n; end if;

-- The six checks that are the same for both evaluations.
insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select e.id, v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache-2.0. Sus referencias de iOS y Android están reescritas a partir de ehmo/platform-design-skills (MIT).',
   'LICENSE; NOTICE.md'),
  ('maintenance', 'favorable', 'read',
   '4586 commits desde el 15/11/2025 y 1815 en los últimos 30 días; 3571 son de Paul Bakaus. Cambia muy rápido: hace falta fijar la versión.',
   'git log --since=2026-11-06 --oneline | wc -l; git shortlog -sn HEAD'),
  ('footprint', 'unfavorable', 'read',
   'Un binario del motor (Rust) que se descarga a ~/.impeccable/bin, 45 referencias (553 KB) que se cargan por comando, y PRODUCT.md y .impeccable/ en el proyecto. El detector solo, por npx, no dejó nada en el repo.',
   'README.md (How it works, Installation); skill/reference/; git status tras el escaneo del 06/12/2026'),
  ('security', 'unfavorable', 'read',
   'El binario del motor está fijado y se comprueba con SHA-256. Pero el plugin instala tres hooks (SessionStart, PostToolUse en cada Edit o Write, y Stop) que ejecutan ese binario, y la skill autoriza de antemano Bash(npx impeccable *), que trae la última versión de npm.',
   'skill/scripts/engine-checksums.txt; skill/scripts/impeccable:15; plugin/hooks/hooks.json; skill/SKILL.src.md:7'),
  ('privacy', 'unfavorable', 'read',
   'Telemetría activa por defecto: anónima, registra qué direcciones visuales se mostraron y cuál se eligió, y consulta las actualizaciones cada día. DO_NOT_TRACK=1 la apaga.',
   'README.md:236'),
  ('cost', 'unfavorable', 'read',
   'Gratis, pero la skill se carga sola en cualquier tarea de interfaz y los hooks añaden sus hallazgos tras cada edición.',
   'skill/SKILL.src.md:3; plugin/hooks/hooks.json')
) as v(criterion, result, basis, statement, evidence)
cross join (select id from public.tool_evaluations
            where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')) as e;
get diagnostics n = row_count; if n <> 12 then raise exception 'shared checks: % rows', n; end if;

-- Overlap and fit differ by scope.
insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence, related_tool_id)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and workspace_id is not distinct from (select id from public.workspaces where name = v.workspace)),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence,
  (select id from public.tools where name = v.related)
from (values
  ('research_lab', 'overlap', 'unfavorable', 'observed',
   'El agente ui-ux-reviewer, la skill web-design-guidelines, las reglas de accesibilidad de Biome, el linter del DESIGN.md y las capturas de la e2e ya cubren critique y audit. Lo nuevo es el detector.',
   '.claude/agents/ui-ux-reviewer.md; .claude/skills/web-design-guidelines/; biome.jsonc', null),
  ('research_lab', 'fit', 'favorable', 'observed',
   'Respeta el DESIGN.md: lo escribe en el formato de Google, pide antes de sobrescribirlo y, al refinar, conserva el aspecto. La prueba del detector en 9 pantallas dio hallazgos útiles y ninguno de contraste ni de tamaño de texto (ver el hallazgo).',
   'skill/reference/document.md:3, :71; skill/SKILL.src.md:20; npx impeccable@4.13.3 detect --cdp, 06/12/2026', null),
  (null, 'overlap', 'favorable', 'inferred',
   'Los otros repos no tienen los revisores de interfaz de research_lab. Se solapa en parte con ehmo/platform-design-skills, del que salen sus referencias de iOS y Android.',
   null, 'ehmo/platform-design-skills'),
  (null, 'fit', 'favorable', 'read',
   'Sirve para pantallas web y nativas de iOS y Android, y sigue el DESIGN.md de cada proyecto, que el usuario decidió tener siempre.',
   'skill/SKILL.src.md:3; skill/reference/document.md:3, :71', null)
) as v(workspace, criterion, result, basis, statement, evidence, related);
get diagnostics n = row_count; if n <> 4 then raise exception 'scoped checks: % rows', n; end if;

insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'Prueba única del detector de Impeccable 4.13.3 en research_lab (06/12/2026, app local, DO_NOT_TRACK=1): 0 hallazgos en los 104 archivos de src/ (solo reglas de texto) y 46 en 9 pantallas (claro, oscuro y móvil). 20 «nested cards»: el marco con borde de Table (src/shared/ui/table.tsx:30) dentro de secciones .card, y un .notice dentro de una tarjeta en la receta. 16 «line length»: listas de texto de 125 a 168 caracteres por línea en el proyecto y en la evaluación, en escritorio. 10 «straggler»: una palabra sola en la última línea (text-wrap: pretty lo evita). Ninguno de contraste, tamaño de texto, fuentes o degradados, tampoco en oscuro.',
  'confirmed',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and workspace_id = (select id from public.workspaces where name = 'research_lab'))
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'pbakaus/impeccable' and workspace_name = 'research_lab') is distinct from array[8, 3, 5, 0, 0, 0] then
  raise exception 'research_lab summary does not match';
end if;
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'pbakaus/impeccable' and workspace_id is null) is distinct from array[8, 4, 4, 0, 0, 0] then
  raise exception 'global summary does not match';
end if;
