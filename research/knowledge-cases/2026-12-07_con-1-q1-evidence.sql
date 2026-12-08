-- CON-1, question 1 («¿Cómo se confirma un éxito…?»): the research that was pending, done on 2026-12-07.
-- Four statements read in their sources (W3C Understanding for SC 4.1.3, 2.2.1 and 2.2.2, and NN/g), and the
-- context, the toast option and the recommendation updated to match. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, 'read', v.source_title, v.source_url, v.source_date, v.evidence, '2026-12-07'
from (values
  (7, 'Un mensaje de éxito tras enviar un formulario es un mensaje de estado: se debe anunciar sin recibir el foco, por ejemplo con role="status". Un diálogo que toma el foco no es un mensaje de estado, sino un cambio de contexto.',
   'W3C: Understanding SC 4.1.3 Status Messages', 'https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html', 'Actualizado el 04/10/2026', 'Intent y ejemplos («Your form was successfully submitted»); técnicas ARIA22 y G199'),
  (8, 'Un aviso temporal que desaparece (un «toast») no impone un límite de tiempo si la misma información se puede encontrar de otra forma; si es la única forma, el aviso debe cumplir el criterio: poder desactivarse, ampliarse o ajustarse.',
   'W3C: Understanding SC 2.2.1 Timing Adjustable', 'https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html', 'Actualizado el 10/08/2026', 'Ejemplo del cliente de correo con un mensaje «toast»'),
  (9, 'Lo que «aparece o desaparece según un intervalo fijado» es contenido que se actualiza solo: si empieza solo y se muestra junto a otro contenido, hace falta una forma de pausarlo, detenerlo u ocultarlo, y no hay excepción de cinco segundos.',
   'W3C: Understanding SC 2.2.2 Pause, Stop, Hide', 'https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html', 'Actualizado el 16/11/2026', 'Definición de «auto-updating» y «there is no five second exception»'),
  (10, 'Las notificaciones pasivas se pierden con facilidad porque no piden ninguna acción; un toast vale para información pasiva y no urgente, pero es una mala forma de mostrar un error; un aviso arriba de la página se criticó por quedar lejos de donde la persona estaba mirando.',
   'NN/g: Indicators, Validations, and Notifications: Pick the Correct Communication Option', 'https://www.nngroup.com/articles/indicators-validations-notifications/', '17/01/2024', 'Secciones de notificaciones pasivas y ejemplo del carrito de Mango')
) as v(position, statement, source_title, source_url, source_date, evidence)
join public.knowledge_questions q on q.position = 1
  and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 4 then raise exception 'statements: % rows', n; end if;

update public.knowledge_questions
set context = 'Hoy guardar sin cambiar de página deja «Guardado.» al final del formulario, igual para todo y sin irse; crear y borrar redirigen sin decir nada (UX-004, UX-006). Casi todos los éxitos redirigen; los que no (precio, notas, evaluación) necesitan algo junto a su botón. Lo que faltaba investigar (cómo cumple un aviso que se cierra solo los SC 2.2.1, 2.2.2 y 4.1.3) está en las afirmaciones 7 a 10.',
    recommendation = 'Aviso en la página tras redirigir y mensaje de estado junto al botón sin redirigir. Los dos se anuncian con role="status" (SC 4.1.3); el aviso de la página nueva está donde va la atención al llegar, y el mensaje junto al botón, donde se actuó (NN/g). Un toast que se cierra solo pediría además una forma de pausarlo, detenerlo u ocultarlo (SC 2.2.2), y solo valdría si lo que dice se ve también en otro sitio (SC 2.2.1).'
where position = 1 and project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'question: % rows', n; end if;

update public.knowledge_options
set cons = 'Desaparece y se pierde con facilidad (NN/g). Para cumplir el SC 2.2.2 necesita una forma de pausarlo, detenerlo u ocultarlo, y solo vale si lo que dice se ve también en otro sitio (SC 2.2.1)'
where position = 1 and question_id = (select q.id from public.knowledge_questions q
  join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 1);
get diagnostics n = row_count; if n <> 1 then raise exception 'option: % rows', n; end if;
