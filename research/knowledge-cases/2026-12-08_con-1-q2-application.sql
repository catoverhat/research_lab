-- CON-1, question 2: where and when the user's decision was applied (2026-12-08), and what the e2e saw before the
-- fix, which confirms statement 8 (it was inferred from the code). The result is recorded later, once the user has
-- used it. Run after 2026-12-08_con-1-q2-decision.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, 13,
  'Antes del arreglo, en Edge y sin red, enviar el formulario de un precio lanzó «TypeError: Failed to fetch»: salió la página de error de la app y el formulario desapareció con lo escrito. Confirma la afirmación 8.',
  'observed', 'Prueba e2e de Research Lab', null, '08/12/2026',
  'e2e/states.spec.ts, «a form sent without connection says so and keeps what was typed», ejecutada antes de cambiar src/shared/ui/form.tsx',
  '2026-12-08'
from public.knowledge_questions q
where q.position = 2 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'statement: % rows', n; end if;

update public.knowledge_questions
set applied_in = 'Commit ce759f3: ActionForm atrapa el fallo de red, lo dice junto al botón y conserva lo escrito y las fotos (src/shared/ui/form.tsx, src/shared/network-error.ts); probado sin red en e2e/states.spec.ts y e2e/captures.spec.ts',
    applied_on = '2026-12-08'
where position = 2 and project_id = (select id from public.research_projects where key = 'CON-1')
  and decision is not null and applied_in is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'application: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 2 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'applied' then
  raise exception 'question 2 should be applied';
end if;
