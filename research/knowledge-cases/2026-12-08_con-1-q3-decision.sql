-- CON-1, question 3: the user's decision (2026-12-08), given in the conversation after reading statements 4 to 10.
-- It matches the agent's recommendation: option 1 (void with a reason) plus option 3 (warn before saving); the
-- chosen option is the first, and the decision says both. Run after 2026-12-08_con-1-q3-evidence.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions q
set decision = 'Anular con motivo y avisar antes: un precio equivocado se anula con su motivo, sigue en el historial como anulado y deja de contar en los costes; la anulación es definitiva (si se anula el que no era, se añade otra vez); la base impide cambiar o borrar precios, solo anularlos; y antes de guardar un precio que es más del doble o menos de la mitad del último del mismo producto, se pregunta.',
    decided_on = '2026-12-08',
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 1)
where q.position = 3 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 3 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'decided' then
  raise exception 'question 3 should be decided';
end if;
