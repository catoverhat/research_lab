-- CON-1, question 4: where and when the user's decision was applied (2026-12-08), and what the e2e sees now,
-- which answers statement 12 (inferred: without validation before sending, an empty price would reach the price
-- check and, offline, show the connection warning). The result is recorded later, once the user has used it.
-- Run after 2026-12-08_con-1-q4-decision.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, 13,
  'Con el Form y el Field de Base UI, enviar el precio vacío dice «Escribe un número.» junto al campo, lleva el foco a él y no envía nada: ni sale el aviso de salto de precio ni hay petición al servidor; sin conexión dice lo mismo, no el aviso de red; y un 0 en el tamaño del envase dice «Escribe un número mayor que 0.» antes de enviar. El servidor usa las mismas palabras. Lo que preveía la afirmación 12 ya no pasa.',
  'observed', 'Prueba e2e de Research Lab', null, '08/12/2026',
  'e2e/states.spec.ts, «a form with a field to fix says what to do next to it, sends nothing and takes the focus there»; e2e/food.spec.ts, la cantidad 0 en una fila de receta',
  '2026-12-08'
from public.knowledge_questions q
where q.position = 4 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'statement: % rows', n; end if;

update public.knowledge_questions
set applied_in = 'Commit 00d8435: ActionForm y Field sobre el Form y el Field de Base UI, sin la burbuja del navegador; un mensaje propio por tipo de fallo (src/shared/ui/field-messages.ts), el mismo que usa el servidor; los cinco campos que piden más de 0 y los controles de fila dentro de Field; probado en e2e/states.spec.ts y e2e/food.spec.ts',
    applied_on = '2026-12-08'
where position = 4 and project_id = (select id from public.research_projects where key = 'CON-1')
  and decision is not null and applied_in is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'application: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 4 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'applied' then
  raise exception 'question 4 should be applied';
end if;
