-- CON-1, question 4: the user's decision (2026-12-08), given in the conversation after reading statements 4 to 12.
-- It matches the agent's recommendation (option 3). Run after 2026-12-08_con-1-q4-evidence.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions q
set decision = 'Validación propia antes de enviar: los formularios usan Form y Field de Base UI, que apagan la burbuja del navegador, comprueban las restricciones al enviar, llevan el foco al primer error y muestran un mensaje propio en español junto al campo; los errores del servidor salen en el mismo sitio.',
    decided_on = '2026-12-08',
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 4 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 4 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'decided' then
  raise exception 'question 4 should be decided';
end if;
