-- Decision on the Stitch CLI (2026-12-07): the user rejected it after reading the evaluation, and asked to record
-- the reasons as a finding. Run after 2026-12-07_stitch-cli.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.tool_evaluations
set decision = 'reject',
    decided_on = '2026-12-07',
    notes = replace(notes, ' Sin decisión todavía.', ' Decidido por el usuario el 07/12/2026: no adoptarlo.')
where tool_id = (select id from public.tools where name = '@google/stitch')
  and workspace_id is null and decision is null and notes like '% Sin decisión todavía.';
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'No se adopta el CLI de Stitch (decidido por el usuario el 07/12/2026). Lo único que añade al servidor MCP ya conectado es stitch capture y Loop, y los dos envían a Google lo que el kit de Stitch deja fuera: capture sube las páginas de la app local, que muestran los datos de investigación importados, cuando el kit pide solo ejemplos inventados; Loop necesita que la GitHub App de Stitch acceda a este repo privado y sube su código. Para lo que pide el kit basta el servidor MCP.',
  'confirmed',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = '@google/stitch') and workspace_id is null)
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;
