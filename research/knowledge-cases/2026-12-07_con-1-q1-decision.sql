-- CON-1, question 1: the user's decision (2026-12-07), given in the conversation after reading statements 1 to 10.
-- It differs from the agent's recommendation (option 2), which stays recorded. Run after 2026-12-07_con-1-q1-evidence.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions q
set decision = 'Los dos: aviso en la página tras redirigir (crear, borrar) y toast al guardar sin cambiar de página (precio, notas, evaluaciones).',
    decided_on = '2026-12-07',
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 1 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 1 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'decided' then
  raise exception 'question 1 should be decided';
end if;
