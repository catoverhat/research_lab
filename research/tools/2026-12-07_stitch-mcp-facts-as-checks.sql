-- One standard for HER-1 (2026-12-07; the user: «fix the two words, keep a standard»). As the glossary says, a
-- finding (Hallazgo) is what was concluded; a fact with its basis is a check (Comprobación). Two facts about the
-- Stitch MCP server had been recorded as findings (2026-12-07_stitch-mcp-adoption.sql and
-- 2026-12-07_stitch-mcp-credits.sql): they become checks of its evaluation and the findings are removed.
-- The finding of 2026-12-07_stitch-cli-decision.sql stays: it is the conclusion behind a decision.
-- Run after those scripts. Run with research/run-as-owner.mjs (see its header). Each statement checks its rows.

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp') and workspace_id is null),
  v.criterion::public.tool_criterion, v.result, 'observed', v.statement, v.evidence
from (values
  ('fit', 'favorable',
   'Conectado el 07/12/2026, expone 19 herramientas con los nombres de la versión V1: create_project, get_project, list_projects, update_project, delete_project; list_screens, get_screen, update_screen, edit_screens, generate_screen_from_text, generate_variants; create_design_system, create_design_system_from_design_md, list_design_systems, update_design_system, apply_design_system, upload_design_md; y download_file. Confirma lo que la evaluación había leído en las skills y el SDK de Google Labs.',
   'claude mcp list («stitch … Connected») y las herramientas que cargó la sesión del 07/12/2026'),
  ('cost', null,
   'La cuenta de Stitch del usuario tiene 400 créditos al día. Cuántos gasta cada generación y el precio siguen sin comprobar.',
   'Página de uso de Stitch, en una captura del usuario del 07/12/2026: «Usage Today · Daily Credits 0 / 400»')
) as v(criterion, result, statement, evidence);
get diagnostics n = row_count; if n <> 2 then raise exception 'checks: % rows', n; end if;

delete from public.findings
where tool_evaluation_id = (select id from public.tool_evaluations
    where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp') and workspace_id is null)
  and (statement like 'Conectado el 07/12/2026, el servidor MCP de Stitch expone 19 herramientas%'
    or statement like 'La cuenta de Stitch del usuario tiene 400 créditos al día%');
get diagnostics n = row_count; if n <> 2 then raise exception 'findings: % rows', n; end if;

-- Final check: 8 checks + 2 (fit favorable, cost undetermined), and no findings left on this evaluation.
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'stitch.googleapis.com/mcp') is distinct from array[10, 7, 0, 0, 3, 0] then
  raise exception 'summary does not match';
end if;
if exists (select 1 from public.findings f
           join public.tool_evaluations e on e.id = f.tool_evaluation_id
           join public.tools t on t.id = e.tool_id
           where t.name = 'stitch.googleapis.com/mcp') then
  raise exception 'findings left on the MCP evaluation';
end if;
