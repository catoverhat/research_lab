-- Adoption of the Stitch MCP server (2026-12-07): the user connected it at user scope (claude mcp add --scope user),
-- following the evaluation's conditions (2026-12-07_stitch-mcp.sql, which must run first). Records the user's
-- decision, the global adoption and, as a finding, the tool list observed once connected (it was unverified).
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.tool_evaluations
set decision = 'adopt_with_conditions',
    decided_on = '2026-12-07',
    notes = notes || ' Decidido por el usuario el 07/12/2026: lo conectó a nivel de usuario con su propia clave (claude mcp list: «stitch … Connected»).'
where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp')
  and workspace_id is null and decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, evaluation_id, notes) values (
  (select id from public.tools where name = 'stitch.googleapis.com/mcp'),
  null, 'full', null, '2026-12-07',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp') and workspace_id is null),
  'Conectado por HTTP a nivel de usuario (claude mcp add --transport http --scope user), con la clave en la configuración del usuario, fuera de los repos. Solo el servidor, sin las skills de stitch-skills. Se usa en las rondas de diseño que pida el usuario, subiendo antes el DESIGN.md del proyecto como sistema de diseño.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'Conectado el 07/12/2026, el servidor MCP de Stitch expone 19 herramientas con los nombres de la versión V1: create_project, get_project, list_projects, update_project, delete_project; list_screens, get_screen, update_screen, edit_screens, generate_screen_from_text, generate_variants; create_design_system, create_design_system_from_design_md, list_design_systems, update_design_system, apply_design_system, upload_design_md; y download_file. Confirma lo que la evaluación había leído en las skills y el SDK de Google Labs. Siguen sin comprobar los límites, el precio y la retención de datos.',
  'confirmed',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp') and workspace_id is null)
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;
