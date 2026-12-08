-- CON-1, question 5: the user's decision (2026-12-08), given in the conversation after reading statements 4 to 11.
-- It matches the agent's recommendation (option 3) and settles what the recommendation left open: suppliers can
-- be merged, as the one exception to «a price never changes». Run after 2026-12-08_con-1-q5-evidence.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions q
set decision = 'Borrar solo un proyecto vacío, sin liberar su clave: la base impide borrar uno con datos y el número de clave no retrocede nunca, así que una clave borrada no se reutiliza; archivar sigue siendo lo normal para uno que ya no se usa. Una pantalla de proveedores permite renombrarlos, borrar los que no tienen precios y unir uno mal escrito con el bueno: unir mueve sus precios al bueno y es la única excepción a «un precio no cambia», porque la observación es la misma y solo su nombre estaba repetido.',
    decided_on = '2026-12-08',
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 5 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 5 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'decided' then
  raise exception 'question 5 should be decided';
end if;
