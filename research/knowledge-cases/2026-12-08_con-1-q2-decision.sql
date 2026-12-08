-- CON-1, question 2: the user's decision (2026-12-08), given in the conversation after reading statements 5 to 12.
-- It matches the agent's recommendation (option 1). Run after 2026-12-08_con-1-q2-evidence.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions q
set decision = 'Atrapar el error: el formulario compartido dice junto al botón que no hubo conexión y que lo escrito sigue ahí, y conserva lo escrito y las fotos para reintentar a mano.',
    decided_on = '2026-12-08',
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 1)
where q.position = 2 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 2 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'decided' then
  raise exception 'question 2 should be decided';
end if;
