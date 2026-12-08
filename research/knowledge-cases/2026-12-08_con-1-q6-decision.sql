-- CON-1, question 6: the user's decision (2026-12-08), given in the conversation after reading statements 3 to 9.
-- It matches the agent's recommendation (option 3). Run after 2026-12-08_con-1-q6-evidence.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions q
set decision = 'Crear las hipótesis desde la app y congelarlas al probarlas: un formulario (enunciado y razonamiento) en «Hipótesis y conclusiones» del proyecto; la base impide cambiar el enunciado en cuanto un experimento realizado la pone a prueba (su veredicto sí cambia), como la receta probada; hasta entonces se edita y, sin experimentos, se borra. Si el proyecto no tiene ninguna, el alta de experimento lo dice y enlaza al formulario.',
    decided_on = '2026-12-08',
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 6 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 6 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'decided' then
  raise exception 'question 6 should be decided';
end if;
