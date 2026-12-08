-- CON-1, question 6 («¿Las hipótesis se crean desde la app?»): the research that was pending, done on 2026-12-08.
-- Seven new statements: what the app already does with hypotheses and conclusions, that the plan's line is out of
-- date, what a hypothesis is in the database, NN/g on empty states, preregistration (COS and OSF), and what
-- follows for Research Lab. A third option (create them and freeze the statement once tested), which becomes the
-- recommendation. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, v.basis, v.source_title, v.source_url, v.source_date, v.evidence, '2026-12-08'
from (values
  (3, 'La app ya añade y borra conclusiones y cambia el veredicto de una hipótesis desde el informe del experimento, pero no crea, edita ni borra hipótesis. El alta de experimento muestra siempre «Hipótesis que pone a prueba»: sin hipótesis en el proyecto, solo ofrece «Ninguna». Las hipótesis están en el núcleo común, no en un módulo: sirven a cualquier tipo de proyecto.',
   'read', 'Código de Research Lab', null, null,
   'src/core/findings/actions.ts:9,27,36; src/modules/food/experiments/report/capture.tsx:206,268; src/modules/food/experiments/experiment-fields.tsx:48-55; src/core/findings/evidence-section.tsx:47'),
  (4, 'La línea del plan que deja fuera de la UI las hipótesis y los hallazgos ya no describe la app: las conclusiones y las evaluaciones sensoriales se registran desde ella; solo las hipótesis siguen por script.',
   'read', 'Plan de implementación y código de Research Lab', null, null,
   'docs/implementation-plan.md:39; src/modules/food/experiments/report/capture.tsx (añadir conclusión y evaluación sensorial)'),
  (5, 'Una hipótesis tiene enunciado, razonamiento y estado (pendiente, en prueba, respaldada, refutada o no concluyente) y guarda cuándo se creó; un experimento apunta a una.',
   'read', 'Migración research_core', null, '27/11/2026',
   'supabase/migrations/20261127015450_research_core.sql:135-151'),
  (6, 'Un estado vacío no debe quedarse en blanco: dice qué podría haber ahí y cómo llenarlo, y mejor aún enlaza directo a los pasos; un mensaje que pide algo sin decir cómo ni dónde hacerlo no ayuda.',
   'read', 'NN/g: Designing Empty States in Complex Applications: 3 Guidelines', 'https://www.nngroup.com/articles/empty-state-interface-design/', '19/09/2021',
   '«Use Empty States to Provide Direct Pathways for Key Tasks» y «Conclusion» (Kate Kaplan)'),
  (7, 'Prerregistrar es fijar el plan, con al menos una prueba confirmatoria, antes del estudio: los mismos datos no pueden generar y poner a prueba una hipótesis, y así se distingue lo planeado de lo que no. Se puede actualizar antes de analizar los datos; lo que cambia después de ver resultados se marca como exploratorio.',
   'read', 'Center for Open Science: Preregistration', 'https://www.cos.io/initiatives/prereg', 'Sin fecha en la página',
   'Apartados sobre qué es, por qué prerregistrar, cuándo y cómo cambiar un prerregistro'),
  (8, 'Un prerregistro es una versión con fecha y de solo lectura del plan, publicada antes de recoger o analizar los datos: una vez enviada no se puede editar.',
   'read', 'OSF Support: Welcome to Registrations and Preregistrations', 'https://help.osf.io/article/330-welcome-to-registrations', null,
   'Introducción («Overview») y apartado sobre editar un registro'),
  (9, 'En Research Lab, la fecha de creación de una hipótesis ya hace de sello: si se escribe en la app antes del experimento, queda prerregistrada. Pero si su enunciado se puede cambiar después de que un experimento realizado la ponga a prueba, se podría reescribir tras ver el resultado; la receta probada ya se protege así (se congela).',
   'inferred', 'Código y reglas de Research Lab', null, null,
   'Afirmaciones 5, 7 y 8; CLAUDE.md, «Reglas de datos» (receta con experimentos realizados)')
) as v(position, statement, basis, source_title, source_url, source_date, evidence)
join public.knowledge_questions q on q.position = 6
  and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 7 then raise exception 'statements: % rows', n; end if;

update public.knowledge_options o
set how = v.how, pros = v.pros, cons = v.cons
from (values
  (1, 'Un formulario de hipótesis (enunciado y razonamiento) en la sección «Hipótesis y conclusiones» del proyecto; si no hay ninguna, el alta de experimento lo dice y enlaza a él',
      'El alta de experimento deja de pedir algo imposible (afirmaciones 3 y 6), y la hipótesis se escribe antes del experimento, como pide el prerregistro (afirmaciones 7 y 8)',
      'Adelanta lo que el plan dejó para scripts, aunque esa línea ya no describe la app (afirmación 4). Un enunciado editable se podría reescribir tras ver el resultado (afirmación 9)'),
  (2, 'El vacío dice que las hipótesis se cargan por script, y el alta de experimento no las pide si no hay',
      'Mínimo y sin código de datos',
      'Sigue sin poder crearse desde el móvil, y obliga a un script para algo que la app ya hace con las conclusiones (afirmación 4)')
) as v(position, how, pros, cons)
where o.position = v.position
  and o.question_id = (select q.id from public.knowledge_questions q
    join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 6);
get diagnostics n = row_count; if n <> 2 then raise exception 'options: % rows', n; end if;

insert into public.knowledge_options (question_id, position, label, how, pros, cons)
select q.id, 3, 'Crearlas desde la app y congelarlas al probarlas',
  'Como la opción 1, y además la base impide cambiar el enunciado de una hipótesis en cuanto un experimento realizado la pone a prueba (su veredicto sí cambia); hasta entonces se edita y, sin experimentos, se borra',
  'Lo de la opción 1, y la hipótesis queda como un prerregistro: escrita antes y sin reescribirse tras el resultado (afirmaciones 7 a 9). Es la misma regla que ya protege la receta probada',
  'Una migración con su regla y sus pruebas. Si hay que corregir una ya probada, se crea otra'
from public.knowledge_questions q
where q.position = 6 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'option 3: % rows', n; end if;

update public.knowledge_questions q
set context = 'El alta de experimento pide «Hipótesis que pone a prueba», pero la app no deja crear hipótesis ni dice cómo se añaden (UX-023). Lo que faltaba investigar (qué hace ya la app, si el plan sigue vigente, qué piden las guías de estados vacíos y el prerregistro) está en las afirmaciones 3 a 9.',
    recommendation = 'Crearlas desde la app y congelar su enunciado en cuanto un experimento realizado la pone a prueba (opción 3): el alta de experimento deja de pedir algo imposible, y la hipótesis queda escrita antes del resultado y sin reescribirse después, que es lo que da valor a un prerregistro (afirmaciones 7 a 9). Si el proyecto no tiene ninguna, el alta de experimento lo dice y enlaza al formulario (afirmación 6).',
    recommended_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 6 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'question: % rows', n; end if;

if (select statements from public.v_knowledge_questions
    where position = 6 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 9 then
  raise exception 'question 6 should have 9 statements';
end if;
