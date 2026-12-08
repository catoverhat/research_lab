-- CON-1, question 6: where and when the user's decision was applied (2026-12-08), and what the database and the
-- app do now, which ends statement 1 (the new experiment asked for something impossible) and makes statement 9
-- hold (the hypothesis is not rewritten after the result). The result is recorded later, once the user has used
-- it. Run after 2026-12-08_con-1-q6-decision.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, 10,
  'Una hipótesis ya se crea, se edita y se borra desde «Hipótesis y conclusiones», y el alta de experimento enlaza a ella si no hay ninguna. En cuanto un experimento realizado la pone a prueba, su enunciado y también su razonamiento dejan de cambiar (su veredicto sí); un experimento realizado no cambia la hipótesis que probó; una con experimentos no se borra; y su fecha de creación no se toca. Límite conocido: borrar un experimento realizado, que es legítimo si se registró por error, la libera.',
  'observed', 'Pruebas pgTAP y e2e de Research Lab', null, '08/12/2026',
  'supabase/tests/tested_hypotheses.sql (36 pruebas, 394 en total); e2e/projects.spec.ts, el recorrido de las hipótesis, ejecutadas el 08/12/2026',
  '2026-12-08'
from public.knowledge_questions q
where q.position = 6 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'statement: % rows', n; end if;

update public.knowledge_questions
set applied_in = 'Commits a0505ed (la base: el enunciado y el razonamiento de una hipótesis probada no cambian, un experimento realizado no cambia su hipótesis, una con experimentos no se borra, y solo se enlazan hipótesis del mismo dueño) y b3e41dc (la app: crear, editar y borrar hipótesis, su estado y el enlace desde el alta de experimento); probado en supabase/tests/tested_hypotheses.sql y e2e/projects.spec.ts',
    applied_on = '2026-12-08'
where position = 6 and project_id = (select id from public.research_projects where key = 'CON-1')
  and decision is not null and applied_in is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'application: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 6 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'applied' then
  raise exception 'question 6 should be applied';
end if;
