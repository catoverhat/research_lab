-- Evaluation of the frontend-design skill from anthropics/skills for the user's projects (global scope,
-- 2026-12-04), in project HER-1. Not adopted: nothing is installed.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'anthropics/skills/frontend-design', 'skill', 'https://github.com/anthropics/skills/tree/main/skills/frontend-design',
  'Apache-2.0', 'Anthropic',
  'Una skill de solo texto (SKILL.md, 71 líneas) para dar a una interfaz una identidad visual propia: primero un plan con paleta, tipografías, maqueta y principios; después lo revisa contra el encargo para quitar lo que suene a plantilla, y al construir se critica con capturas. Incluye una lista de rasgos de las páginas generadas por IA y reglas para los textos de la interfaz.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'anthropics/skills/frontend-design'),
  null,
  '¿Aporta a mis proyectos para diseñar interfaces, y en cuáles?',
  'completed', 'c82f95bc9d46711013adb11f692bcd915f559ce0', '2026-12-04',
  'adopt_with_conditions',
  'Copiar solo skills/frontend-design, con su LICENSE.txt, en ~/.claude/skills, con disable-model-invocation: true para que solo se active con /frontend-design, y no usarla en repos que ya tengan un DESIGN.md. No instalar el plugin frontend-design@claude-plugins-official, que se activa solo en cualquier tarea de interfaz.',
  'No se probó en un diseño real. No se comparó con la versión del plugin oficial (claude-plugins-official, 48f690a), que puede ser distinta. No se comprobó contra Bringhurst su regla de líneas de menos de 80 caracteres.',
  'reject', '2026-12-04',
  'Decisión del usuario: registrarla sin instalarla, porque todo proyecto nuevo tendrá su DESIGN.md. La recomendación se hizo antes de saberlo.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'anthropics/skills/frontend-design')
     and revision = 'c82f95bc9d46711013adb11f692bcd915f559ce0'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache 2.0. Una copia tiene que llevar su LICENSE.txt.',
   'skills/frontend-design/LICENSE.txt:1-3'),
  ('maintenance', 'favorable', 'read',
   'De Anthropic. La skill cambió 4 veces, la última el 03/09/2026 (#1713); el repo tiene 17 colaboradores y entre 2 y 6 commits al mes. El README la presenta como ejemplo, solo con fines de demostración y educativos.',
   'git log -- skills/frontend-design; git shortlog -sn HEAD; README.md:22-24'),
  ('footprint', 'favorable', 'read',
   'Dos archivos (20 KB), sin scripts ni hooks. El plugin example-skills del marketplace instalaría 12 skills; copiada sola, solo esta.',
   'git ls-files skills/frontend-design; .claude-plugin/marketplace.json'),
  ('security', 'favorable', 'read',
   'Solo instrucciones: no ejecuta código ni pide instalar nada. Lo único que pide además de escribir código es hacer capturas para revisar el diseño.',
   'skills/frontend-design/SKILL.md:1-71'),
  ('privacy', 'favorable', 'read',
   'Sin llamadas de red. Pide usar lo que haya en la memoria sobre las preferencias del cliente, que es local.',
   'skills/frontend-design/SKILL.md:13'),
  ('cost', 'favorable', 'read',
   'Gratis. Al cargarse ocupa 9,4 KB, unos 2.400 tokens; con activación automática, su descripción está en cada sesión.',
   'wc -c skills/frontend-design/SKILL.md = 9461; SKILL.md:3'),
  ('overlap', 'unfavorable', 'observed',
   'En research_lab, la dirección visual ya la fijan DESIGN.md y el kit de Stitch, y la revisan web-design-guidelines y ui-ux-reviewer. Ninguna herramienta del inventario crea una identidad visual nueva, pero cada proyecto nuevo tendrá su DESIGN.md.',
   'v_tool_inventory, 04/12/2026; docs/design/DESIGN.md; .claude/agents/ui-ux-reviewer.md'),
  ('fit', 'unfavorable', 'observed',
   'Sirve para interfaces sin dirección visual. En research_lab empujaría a un rediseño: CLAUDE.md solo admite los tokens de globals.css, y la skill marca como rasgos de IA la fuente monoespaciada en etiquetas y los datos separados por «·», que DESIGN.md eligió a propósito. La propia skill dice que manda el encargo.',
   'skills/frontend-design/SKILL.md:43, 45; docs/design/DESIGN.md:217, 246 (research_lab)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'anthropics/skills/frontend-design') is distinct from array[8, 6, 2, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
