-- Stitch daily credits (2026-12-07), as a finding on the Stitch MCP server evaluation in HER-1: the user shared
-- the usage page of their Stitch account. Its cost check stays undetermined: the cost per generation is unknown.
-- Run after 2026-12-07_stitch-mcp.sql. Run with research/run-as-owner.mjs (see its header).
-- Each statement checks how many rows it wrote.

insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'La cuenta de Stitch del usuario tiene 400 créditos al día: su página de uso mostraba «Usage Today · Daily Credits 0 / 400» el 07/12/2026. Cuántos créditos gasta cada generación, el precio y la retención de datos siguen sin comprobar.',
  'confirmed',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp') and workspace_id is null)
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;
