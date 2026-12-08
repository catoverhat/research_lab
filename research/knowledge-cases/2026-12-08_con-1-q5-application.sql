-- CON-1, question 5: where and when the user's decision was applied (2026-12-08), and what the database and the
-- app do now, which ends statement 3 (a deleted key came back) and the SQL cleanups of statement 1. The result is
-- recorded later, once the user has used it. Run after 2026-12-08_con-1-q5-decision.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, 12,
  'La base ya rechaza borrar un proyecto con datos y un proveedor con precios; un proyecto vacío se borra desde su página y su número de clave no vuelve (el siguiente sigue la cuenta); unir dos proveedores mueve todos los precios del equivocado, también los anulados, y es el único camino: un cambio directo del proveedor de un precio sigue rechazado. Lo que en la auditoría hubo que hacer por SQL (afirmación 1) ya se hace desde la app, y la clave borrada ya no se reutiliza (afirmación 3).',
  'observed', 'Pruebas pgTAP y e2e de Research Lab', null, '08/12/2026',
  'supabase/tests/empty_projects_and_supplier_merge.sql (49 pruebas, 358 en total); e2e/projects.spec.ts y e2e/suppliers.spec.ts, ejecutadas el 08/12/2026',
  '2026-12-08'
from public.knowledge_questions q
where q.position = 5 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'statement: % rows', n; end if;

update public.knowledge_questions
set applied_in = 'Commits 4b6aa0d (la base: solo se borra un proyecto vacío, un contador de claves que solo sube, un proveedor con precios no se borra y merge_suppliers es la única excepción a «un precio no cambia») y 8787c92 (las pantallas: «Borrar proyecto» si está vacío y la pantalla «Proveedores» para renombrar, borrar y unir); probado en supabase/tests/empty_projects_and_supplier_merge.sql, e2e/projects.spec.ts y e2e/suppliers.spec.ts',
    applied_on = '2026-12-08'
where position = 5 and project_id = (select id from public.research_projects where key = 'CON-1')
  and decision is not null and applied_in is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'application: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 5 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'applied' then
  raise exception 'question 5 should be applied';
end if;
