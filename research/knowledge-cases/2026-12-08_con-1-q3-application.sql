-- CON-1, question 3: where and when the user's decision was applied (2026-12-08), and what the database does
-- now, which ends statements 2 and 5 (the database let anyone delete or change a price). The result is recorded
-- later, once the user has used it. Run after 2026-12-08_con-1-q3-decision.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, 11,
  'Con la migración 20261208154447 la base ya no deja borrar ni cambiar un precio (importe, fecha, proveedor ni notas), ni nacer anulado: solo anularlo con un motivo que no esté en blanco, una vez y sin deshacerlo; la fecha la pone la base. El anulado sigue en el historial y sale del último precio y de los costes de recetas, experimentos y del contexto. Las afirmaciones 2 y 5 dejan de valer.',
  'observed', 'Pruebas pgTAP de Research Lab', null, '08/12/2026',
  'supabase/tests/price_voids.sql (32 pruebas) y research_core.sql, ejecutadas el 08/12/2026: 307 pasan',
  '2026-12-08'
from public.knowledge_questions q
where q.position = 3 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'statement: % rows', n; end if;

update public.knowledge_questions
set applied_in = 'Commits 397cda5 (la base: anulación con motivo, sin editar ni borrar precios, y las vistas sin los anulados) y dae2593 (la ficha del producto: «Anular» con motivo, la fila anulada en el historial y el aviso antes de guardar un precio de más del doble o menos de la mitad del último); probado en supabase/tests/price_voids.sql y e2e/products.spec.ts',
    applied_on = '2026-12-08'
where position = 3 and project_id = (select id from public.research_projects where key = 'CON-1')
  and decision is not null and applied_in is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'application: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 3 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'applied' then
  raise exception 'question 3 should be applied';
end if;
