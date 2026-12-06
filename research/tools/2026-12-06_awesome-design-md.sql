-- Evaluation of VoltAgent/awesome-design-md for research_lab and the user's new projects
-- (global scope, 2026-12-06), in project HER-1. Not adopted, so no adoption is recorded.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'VoltAgent/awesome-design-md', 'other', 'https://github.com/VoltAgent/awesome-design-md', 'MIT', 'VoltAgent',
  'Colección de 134 DESIGN.md, cada uno la interpretación de VoltAgent del estilo de otra marca (Vercel, Stripe, Supabase…), para copiarlo al proyecto y pedir al agente una página que se vea así. Solo Markdown.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'VoltAgent/awesome-design-md'),
  null,
  '¿Sirve un DESIGN.md de esta colección en research_lab o como punto de partida de un proyecto nuevo?',
  'completed', 'dd50aa80080529ed23ef8e5a908e3fbd298ce625', '2026-12-06',
  'reject',
  null,
  'Solo se leyó: no se comparó ningún color ni fuente con el sitio real, y el linter se pasó a 4 de los 134 archivos (vercel, supabase, linear.app y github).',
  'reject', '2026-12-06',
  'Confirmado por el usuario: no adoptar; registrar la evaluación. El DESIGN.md de un proyecto nuevo sale de Stitch y de su propia marca, no de copiar la de otro.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'VoltAgent/awesome-design-md')
     and revision = 'dd50aa80080529ed23ef8e5a908e3fbd298ce625'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT para el texto del repo. No cubre las marcas que describe: cada archivo se presenta como una «interpretación inspirada» de la marca.',
   'LICENSE; design-md/vercel/DESIGN.md:4'),
  ('maintenance', 'unfavorable', 'read',
   '71 commits desde el 31/03/2026, casi todos de un mantenedor y en tandas («Add 50 DESIGN.md files»); 2 en los últimos 30 días. No acepta pull requests de DESIGN.md, y 84 de las 134 entradas del README enlazan a getdesign.md, su sitio comercial, adonde dice que se movió el contenido.',
   'git log --oneline | wc -l; git shortlog -sn HEAD; CONTRIBUTING.md; grep -c ''](https://getdesign.md/'' README.md; design-md/vercel/README.md'),
  ('footprint', 'favorable', 'read',
   'Solo Markdown: se copia un archivo y no se instala nada.',
   'find . -type f (DESIGN.md y README.md por carpeta)'),
  ('security', 'favorable', 'read',
   'Sin scripts ni workflows: .github solo tiene FUNDING.yml y una plantilla de incidencia. No se encontraron instrucciones dirigidas al agente en los archivos.',
   '.github/; grep -il ''ignore previous|you must|system prompt'' design-md/*/DESIGN.md'),
  ('privacy', 'favorable', 'read',
   'No se ejecuta nada. Los únicos enlaces de los archivos son a getdesign.md (69), opencode.ai y ollama.com.',
   'grep -ho ''https?://[a-zA-Z0-9.-]*'' design-md/*/DESIGN.md | sort | uniq -c'),
  ('cost', 'favorable', 'read',
   'Gratis. Un archivo ocupa unos 42 KB (~10k tokens) en el contexto, frente a los 12 KB de nuestro DESIGN.md.',
   'wc -c design-md/vercel/DESIGN.md docs/design/DESIGN.md'),
  ('overlap', 'unfavorable', 'observed',
   'research_lab ya tiene su DESIGN.md, hecho con Stitch y que pasa el linter de Google, y el usuario decidió que cada proyecto nuevo tenga el suyo.',
   'docs/design/DESIGN.md; pnpm --package=@google/design.md dlx designmd lint docs/design/DESIGN.md'),
  ('fit', 'unfavorable', 'read',
   'Su uso es que la interfaz se parezca a la de otra marca, lo contrario de un DESIGN.md propio y con riesgo de imitarla. No sigue limpio el formato de Google: 0 errores, pero 51 avisos en vercel, 10 en linear.app y 11 en github, y en supabase el YAML de la cabecera está roto, así que el linter no lee sus tokens (y escribe la marca «Supabaze»).',
   'README.md (What is DESIGN.md?); pnpm --package=@google/design.md dlx designmd lint design-md/{vercel,supabase,linear.app,github}/DESIGN.md')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'VoltAgent/awesome-design-md') is distinct from array[8, 5, 3, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
